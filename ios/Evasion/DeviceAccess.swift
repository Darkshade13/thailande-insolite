import Foundation
import LocalAuthentication
import Security
import UIKit

/// Équivalent de LabAccess : secret et jeton dans le trousseau, protégés par Face ID, Touch ID ou le code.
final class DeviceAccess {
    private let service = "com.evasion.lab.device-access"
    private let activeKey = "evasion_v21_active"
    private var prompting = false
    private var lease: (id: String, account: String, until: Date)?

    private var active: String? { UserDefaults.standard.string(forKey: activeKey) }

    private func matches(_ text: String, _ pattern: String) -> Bool {
        text.range(of: pattern, options: .regularExpression) != nil
    }
    private func uuid(_ v: String) -> Bool { matches(v, "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$") }
    private func token(_ v: String) -> Bool { v.count >= 8 && v.count <= 8192 && v.rangeOfCharacter(from: .whitespacesAndNewlines) == nil }

    private func query(_ account: String) -> [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecAttrAccount as String: account]
    }

    private func read(_ account: String, context: LAContext) -> (OSStatus, [String: String]?) {
        var q = query(account)
        q[kSecReturnData as String] = true
        q[kSecUseAuthenticationContext as String] = context
        var item: CFTypeRef?
        let status = SecItemCopyMatching(q as CFDictionary, &item)
        let value = (item as? Data).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: String] }
        return (status, value)
    }

    private func write(_ account: String, _ value: [String: String], context: LAContext) -> Bool {
        guard let data = try? JSONSerialization.data(withJSONObject: value),
              let control = SecAccessControlCreateWithFlags(nil, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .userPresence, nil)
        else { return false }
        var q = query(account)
        q[kSecUseAuthenticationContext as String] = context
        let update = SecItemUpdate(q as CFDictionary, [kSecValueData as String: data] as CFDictionary)
        if update == errSecSuccess { return true }
        guard update == errSecItemNotFound else { return false }
        q[kSecAttrAccessControl as String] = control
        q[kSecValueData as String] = data
        return SecItemAdd(q as CFDictionary, nil) == errSecSuccess
    }

    func handle(_ request: [String: Any], reply: @escaping ([String: Any]) -> Void) {
        guard let id = request["id"] as? String, uuid(id), let op = request["op"] as? String else { return }
        func result(_ ok: Bool, _ status: String) -> [String: Any] { ["id": id, "ok": ok, "status": status] }
        let supported = LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: nil)

        if op == "status" {
            var out = result(true, "ok")
            out["supported"] = supported
            out["enabled"] = active != nil
            out["ready"] = UIApplication.shared.applicationState == .active
            return reply(out)
        }
        if op == "deactivate" {
            lease = nil
            if let account = active { SecItemDelete(query(account) as CFDictionary) }
            UserDefaults.standard.removeObject(forKey: activeKey)
            return reply(result(true, "disabled"))
        }
        guard supported else { return reply(result(false, "unsupported")) }

        if op == "rotate" {
            let account = request["account"] as? String ?? "", fresh = request["refresh"] as? String ?? ""
            guard uuid(account), token(fresh), let current = lease, current.id == request["lease"] as? String,
                  current.account == account, Date() <= current.until else { return reply(result(false, "expired")) }
            lease = nil
            // Contexte encore valide quelques secondes après le déverrouillage.
            let (status, stored) = read(account, context: context ?? LAContext())
            guard status == errSecSuccess, var value = stored else { return reply(result(false, "reenroll")) }
            value["refresh"] = fresh
            return reply(write(account, value, context: context ?? LAContext()) ? result(true, "ok") : result(false, "reenroll"))
        }

        let enroll = op == "enroll", offline = request["offline"] as? Bool ?? false
        let account = enroll ? request["account"] as? String ?? "" : active ?? ""
        let refresh = request["refresh"] as? String ?? ""
        guard enroll || op == "unlock", uuid(account), !enroll || token(refresh), !prompting else {
            return reply(result(false, "unavailable"))
        }
        prompting = true
        let context = LAContext()
        context.evaluatePolicy(.deviceOwnerAuthentication,
                               localizedReason: enroll ? "Protéger l’accès à ton carnet" : "Déverrouiller ton accès") { success, _ in
            DispatchQueue.main.async {
                self.prompting = false
                self.lease = nil
                guard success else { return reply(result(false, "cancelled")) }
                let (status, stored) = self.read(account, context: context)
                var value: [String: String]
                if let stored, status == errSecSuccess {
                    value = stored
                } else if enroll && status == errSecItemNotFound {
                    var bytes = [UInt8](repeating: 0, count: 32)
                    guard SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes) == errSecSuccess else {
                        return reply(result(false, "error"))
                    }
                    value = ["account": account, "secret": Data(bytes).base64EncodedString()]
                } else {
                    return reply(result(false, "protected-data-unavailable"))
                }
                if enroll {
                    value["refresh"] = refresh
                    guard self.write(account, value, context: context) else { return reply(result(false, "protected-data-unavailable")) }
                    UserDefaults.standard.set(account, forKey: self.activeKey)
                }
                guard let secret = value["secret"] else { return reply(result(false, "protected-data-unavailable")) }
                var out = result(true, "ok")
                out["account"] = account
                out["secret"] = secret
                if !enroll && !offline {
                    guard let saved = value["refresh"], self.token(saved) else { return reply(result(false, "protected-data-unavailable")) }
                    let leaseId = UUID().uuidString.lowercased()
                    self.lease = (leaseId, account, Date().addingTimeInterval(45))
                    self.context = context
                    out["refresh"] = saved
                    out["lease"] = leaseId
                }
                reply(out)
            }
        }
    }

    private var context: LAContext?
}

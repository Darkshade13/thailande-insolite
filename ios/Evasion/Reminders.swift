import UIKit
import UserNotifications

/// Rappels locaux : équivalent de LabReminderReceiver (60 rappels au maximum).
final class Reminders: NSObject, UNUserNotificationCenterDelegate {
    static let shared = Reminders()
    private let center = UNUserNotificationCenter.current()
    private let prefix = "evasion-reminder:"

    func install() { center.delegate = self }

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .list, .sound])
    }

    private func uuid(_ v: String) -> Bool {
        v.range(of: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", options: .regularExpression) != nil
    }

    private func notification(_ key: String, at date: Date?, test: Bool) -> UNNotificationRequest {
        let content = UNMutableNotificationContent()
        content.title = "Évasion"
        content.body = test ? "Notification de test" : "Un rappel de voyage est prévu. Consulte ton carnet."
        content.sound = .default
        let trigger = date.map {
            UNTimeIntervalNotificationTrigger(timeInterval: max(1, $0.timeIntervalSinceNow), repeats: false)
        }
        return UNNotificationRequest(identifier: prefix + key, content: content, trigger: trigger)
    }

    func handle(_ request: [String: Any], reply: @escaping (String) -> Void) {
        let answer: (String) -> Void = { status in DispatchQueue.main.async { reply(status) } }
        let account = request["account"] as? String ?? "", trip = request["trip"] as? String ?? ""
        let action = request["action"] as? String ?? ""
        guard uuid(account), uuid(trip) else { return answer("invalid") }
        let scope = account + "_" + trip + "_"

        center.getNotificationSettings { settings in
            let enabled = settings.authorizationStatus == .authorized
            if action == "permission" {
                if settings.authorizationStatus == .notDetermined {
                    self.center.requestAuthorization(options: [.alert, .sound]) { _, _ in answer("permission") }
                } else {
                    if !enabled {
                        DispatchQueue.main.async {
                            if let url = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(url) }
                        }
                    }
                    answer("permission")
                }
                return
            }
            if action == "test" {
                guard enabled else { return answer("disabled") }
                self.center.add(self.notification("test", at: nil, test: true)) { answer($0 == nil ? "test" : "error") }
                return
            }
            self.center.getPendingNotificationRequests { pending in
                let ids = pending.map(\.identifier).filter { $0.hasPrefix(self.prefix) }
                let mine = ids.filter { $0.hasPrefix(self.prefix + scope) }
                if action == "clear" {
                    self.center.removePendingNotificationRequests(withIdentifiers: mine)
                    return answer("cleared")
                }
                if action == "replace" {
                    guard enabled else { return answer("disabled") }
                    guard let rows = request["schedule"] as? [[String: Any]], rows.count <= 60 else { return answer("limit") }
                    var desired: [String: Date] = [:]
                    for row in rows {
                        let event = row["event"] as? String ?? "", offset = row["offset"] as? Int ?? 0
                        let date = Date(timeIntervalSince1970: (row["at"] as? Double ?? 0) / 1000)
                        let key = scope + event + "_\(offset)"
                        guard self.uuid(event), offset == 60 || offset == 1440, date.timeIntervalSinceNow > 1,
                              date.timeIntervalSinceNow <= 366 * 86400, desired[key] == nil else { return answer("invalid") }
                        desired[key] = date
                    }
                    guard ids.count - mine.count + desired.count <= 60 else { return answer("limit") }
                    self.center.removePendingNotificationRequests(withIdentifiers: mine)
                    let group = DispatchGroup()
                    let lock = NSLock()
                    var failed = false
                    for (key, date) in desired {
                        group.enter()
                        self.center.add(self.notification(key, at: date, test: false)) { error in
                            if error != nil { lock.lock(); failed = true; lock.unlock() }
                            group.leave()
                        }
                    }
                    group.notify(queue: .main) {
                        if failed {
                            self.center.removePendingNotificationRequests(withIdentifiers: desired.keys.map { self.prefix + $0 })
                        }
                        reply(failed ? "error" : "replaced")
                    }
                    return
                }
                let event = request["event"] as? String ?? "", offset = request["offset"] as? Int ?? 0
                guard self.uuid(event), offset == 60 || offset == 1440 else { return answer("invalid") }
                let key = scope + event + "_\(offset)"
                if action == "cancel" {
                    self.center.removePendingNotificationRequests(withIdentifiers: [self.prefix + key])
                    return answer("cancelled")
                }
                guard action == "schedule" else { return answer("invalid") }
                guard enabled else { return answer("disabled") }
                let date = Date(timeIntervalSince1970: (request["at"] as? Double ?? 0) / 1000)
                guard date.timeIntervalSinceNow > 60, date.timeIntervalSinceNow <= 366 * 86400 else { return answer("invalid") }
                guard ids.count < 60 || ids.contains(self.prefix + key) else { return answer("limit") }
                self.center.add(self.notification(key, at: date, test: false)) { answer($0 == nil ? "scheduled" : "error") }
            }
        }
    }
}

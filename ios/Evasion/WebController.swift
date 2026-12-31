import UIKit
import WebKit

/// Équivalent iOS de MainActivity : la page embarquée et ses ponts natifs.
final class WebController: UIViewController, WKScriptMessageHandler, WKNavigationDelegate, UIDocumentPickerDelegate {
    private static let bridges = ["LabTheme", "LabPdf", "LabDocumentPdf", "LabReminders", "LabDeviceAccess", "LabBudgetExport"]
    private var web: WKWebView!
    private let pdf = PdfBridge()
    private let access = DeviceAccess()
    private var export: (id: String, file: URL)?

    override func viewDidLoad() {
        super.viewDidLoad()
        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(AssetHandler(), forURLScheme: AssetHandler.scheme)
        configuration.applicationNameForUserAgent = "EvasionLab/20.58 (+https://github.com/Darkshade13/thailande-insolite)"
        // Mêmes noms d'objets que sur Android : la page n'a pas besoin d'être modifiée.
        let shim = Self.bridges.map {
            "window.\($0)={onmessage:null,postMessage:function(d){window.webkit.messageHandlers.\($0).postMessage(String(d))}};"
        }.joined()
        configuration.userContentController.addUserScript(
            WKUserScript(source: shim, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        for name in Self.bridges { configuration.userContentController.add(self, name: name) }

        web = WKWebView(frame: .zero, configuration: configuration)
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = .clear
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor)
        ])
        applyTheme(dark: traitCollection.userInterfaceStyle == .dark)
        web.load(URLRequest(url: AssetHandler.home))
    }

    private func applyTheme(dark: Bool) {
        overrideUserInterfaceStyle = dark ? .dark : .light
        view.backgroundColor = dark ? UIColor(red: 0x34 / 255, green: 0x25 / 255, blue: 0x2C / 255, alpha: 1)
                                    : UIColor(red: 0xF0 / 255, green: 0xE2 / 255, blue: 0xD0 / 255, alpha: 1)
        view.window?.overrideUserInterfaceStyle = overrideUserInterfaceStyle
    }

    private func send(_ bridge: String, _ text: String) {
        guard web.url == AssetHandler.home else { return }
        web.callAsyncJavaScript("if (window[name] && window[name].onmessage) window[name].onmessage({data: data})",
                                arguments: ["name": bridge, "data": text], in: nil, in: .page, completionHandler: nil)
    }

    private func send(_ bridge: String, json: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: json),
              let text = String(data: data, encoding: .utf8) else { return }
        send(bridge, text)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.protocol == AssetHandler.scheme,
              web.url == AssetHandler.home, let raw = message.body as? String else { return }
        let name = message.name
        if name == "LabTheme" {
            if raw == "dark" || raw == "light" { applyTheme(dark: raw == "dark") }
            return
        }
        let limits = ["LabPdf": 950_000, "LabDocumentPdf": 350_000, "LabReminders": 16_000,
                      "LabDeviceAccess": 18_000, "LabBudgetExport": 1_100_000]
        guard let limit = limits[name], raw.utf8.count <= limit * 2, raw.utf16.count <= limit,
              let request = (try? JSONSerialization.jsonObject(with: Data(raw.utf8))) as? [String: Any],
              let id = request["id"] as? String, id.count <= 60 else { return }
        switch name {
        case "LabPdf": pdf.firstPage(request) { self.send(name, json: $0) }
        case "LabDocumentPdf": pdf.document(request) { self.send(name, json: $0) }
        case "LabReminders": Reminders.shared.handle(request) { self.send(name, json: ["id": id, "status": $0]) }
        case "LabDeviceAccess": access.handle(request) { self.send(name, json: $0) }
        case "LabBudgetExport": exportBudget(id: id, csv: request["csv"] as? String)
        default: break
        }
    }

    // MARK: Export du budget

    private func exportBudget(id: String, csv: String?) {
        guard export == nil else { return send("LabBudgetExport", id + ":busy") }
        guard let csv, csv.utf8.count <= 1_000_000,
              csv.unicodeScalars.starts(with: "\u{FEFF}\"Catégorie\";\"Destination\";".unicodeScalars) else {
            return send("LabBudgetExport", id + ":error")
        }
        let file = FileManager.default.temporaryDirectory.appendingPathComponent("budget-voyage.csv")
        do { try Data(csv.utf8).write(to: file, options: [.atomic, .completeFileProtection]) }
        catch { return send("LabBudgetExport", id + ":error") }
        export = (id, file)
        let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
        picker.delegate = self
        present(picker, animated: true)
    }

    private func finishExport(_ result: String) {
        guard let current = export else { return }
        export = nil
        try? FileManager.default.removeItem(at: current.file)
        send("LabBudgetExport", current.id + ":" + result)
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) { finishExport("ok") }
    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { finishExport("cancelled") }

    // MARK: Navigation

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if url == AssetHandler.home { return decisionHandler(.allow) }
        // Seuls les liens touchés vers les sites prévus sortent, et dans Safari.
        if action.navigationType == .linkActivated, ExternalLinks.allowed(url) { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { web.load(URLRequest(url: AssetHandler.home)) }
}

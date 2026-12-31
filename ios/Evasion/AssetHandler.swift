import WebKit
import UniformTypeIdentifiers

/// Sert uniquement les fichiers embarqués sous assets/lab/.
final class AssetHandler: NSObject, WKURLSchemeHandler {
    static let scheme = "evasion"
    static let home = URL(string: "evasion://app/assets/lab/index.html")!

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "app",
              url.path.hasPrefix("/assets/lab/"),
              let root = Bundle.main.resourceURL?.standardizedFileURL else {
            return task.didFailWithError(URLError(.noPermissionsToReadFile))
        }
        let file = root.appendingPathComponent(String(url.path.dropFirst())).standardizedFileURL
        guard file.path.hasPrefix(root.appendingPathComponent("assets/lab").path + "/"),
              let data = try? Data(contentsOf: file) else {
            return task.didFailWithError(URLError(.fileDoesNotExist))
        }
        let ext = file.pathExtension.lowercased()
        let mime = ["js": "text/javascript", "mjs": "text/javascript"][ext]
            ?? UTType(filenameExtension: ext)?.preferredMIMEType ?? "application/octet-stream"
        let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                       headerFields: ["Content-Type": mime, "Content-Length": String(data.count)])!
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

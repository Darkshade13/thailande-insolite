import UIKit
import PDFKit

/// Rendu des PDF en mémoire : contrairement à Android, aucun fichier temporaire n'est écrit.
final class PdfBridge {
    private let queue = DispatchQueue(label: "evasion.pdf")
    private var buffer = Data()
    private var session: String?
    private var expected = 0

    private static func isPdf(_ data: Data) -> Bool { data.starts(with: Array("%PDF-".utf8)) }

    private static func render(_ page: PDFPage, width: CGFloat, height: CGFloat) -> UIImage? {
        var size = page.bounds(for: .cropBox).size
        if page.rotation % 180 != 0 { size = CGSize(width: size.height, height: size.width) }
        guard size.width > 0, size.height > 0 else { return nil }
        let scale = min(width / size.width, height / size.height)
        let target = CGSize(width: max(1, (size.width * scale).rounded()), height: max(1, (size.height * scale).rounded()))
        return page.thumbnail(of: target, for: .cropBox)
    }

    func firstPage(_ request: [String: Any], reply: @escaping ([String: Any]) -> Void) {
        queue.async {
            var result: [String: Any] = ["id": request["id"] ?? "", "ok": false]
            if let text = request["data"] as? String, let data = Data(base64Encoded: text, options: .ignoreUnknownCharacters),
               data.count <= 700_000, Self.isPdf(data), let page = PDFDocument(data: data)?.page(at: 0),
               let png = Self.render(page, width: 1000, height: 1400)?.pngData() {
                result["ok"] = true
                result["png"] = png.base64EncodedString()
            }
            DispatchQueue.main.async { reply(result) }
        }
    }

    func document(_ request: [String: Any], reply: @escaping ([String: Any]) -> Void) {
        queue.async {
            let result = self.step(request)
            DispatchQueue.main.async { reply(result) }
        }
    }

    private func close() { buffer = Data(); session = nil; expected = 0 }

    private func step(_ request: [String: Any]) -> [String: Any] {
        var out: [String: Any] = ["id": request["id"] ?? "", "ok": false]
        guard let op = request["op"] as? String, let sid = request["session"] as? String else { return out }
        if op == "close" {
            if sid == session { close() }
            out["ok"] = true
            return out
        }
        if op == "begin" {
            guard let size = request["bytes"] as? Int, size >= 12, size <= 5_000_000 else { return out }
            close()
            session = sid
            expected = size
            out["ok"] = true
            return out
        }
        guard sid == session else { return out }
        if op == "append" {
            guard let offset = request["offset"] as? Int, offset == buffer.count,
                  let text = request["data"] as? String, let data = Data(base64Encoded: text, options: .ignoreUnknownCharacters),
                  !data.isEmpty, data.count <= 240_000, buffer.count + data.count <= expected,
                  !buffer.isEmpty || Self.isPdf(data) else { return out }
            buffer.append(data)
            out["ok"] = true
            return out
        }
        guard op == "render", buffer.count == expected, let document = PDFDocument(data: buffer),
              let index = request["page"] as? Int, index >= 0, index < document.pageCount,
              let page = document.page(at: index),
              let jpeg = Self.render(page, width: 900, height: 1200)?.jpegData(compressionQuality: 0.87) else { return out }
        out["ok"] = true
        out["page"] = index
        out["count"] = document.pageCount
        out["image"] = jpeg.base64EncodedString()
        return out
    }
}

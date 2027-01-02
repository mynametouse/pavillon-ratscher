// A real finger for the iPhone simulator: taps, swipes and turns as Apple's own tests make them, which Safari cannot tell from a hand. What a page makes up for itself (touch events of a script)
// moves none of Safari's bars. It goes through a list of steps, one a line (<list>.txt beside this file; finger.sh says which), so that a new question needs no new Swift.
//   warte 1.5                      wait
//   dreh links | rechts | hoch     turn the phone
//   bild name                      a picture: <out>/NN-name.png
//   baum name                      everything Safari calls by a name: <out>/NN-name.txt
//   tipp x y                       in points from the upper left corner; below 0: from the right or the lower edge
//   zieh x1 y1 x2 y2 [speed] [s]   drags, points a second, and how long it rests at the end
//   drueck Teilen|ShareButton      taps the first thing that is called so (label or identifier)
//   kneif 2 Name                   two fingers on it, apart (below 1: together)
//   seite …                        a line of JavaScript for the page (it asks the server for it, a few times a second)
//   lang 300 …                     the same, and as many seconds may pass until it has an answer
//   voll                           fills the screen with the page's own button and a swipe, if the bars are there; up to three times
//   app safari | home | web        what the steps after it are for          taste home     leaves the app          neu     opens Safari's page again
// The page's own measures stand in <out>/seite.jsonl (server.py), what was done here in <out>/finger.txt.
import XCTest

final class Finger: XCTestCase {
  private var out = "/tmp/finger"
  private var t0 = Date()
  private var bilder = 0
  private var befehle = 0

  private func notiz(_ s: String) {
    let z = String(format: "%6.1f  ", Date().timeIntervalSince(t0)) + s + "\n"
    print(z, terminator: "")
    let p = out + "/finger.txt"
    if let h = FileHandle(forWritingAtPath: p) {
      h.seekToEndOfFile()
      h.write(Data(z.utf8))
      h.closeFile()
    } else {
      try? z.write(toFile: p, atomically: true, encoding: .utf8)
    }
  }

  // what the page last said of itself (server.py)
  private func stand() -> [String: Any] {
    guard let d = FileManager.default.contents(atPath: out + "/stand.json"),
      let j = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any]
    else { return [:] }
    return j
  }

  private func warte(_ s: Double) { Thread.sleep(forTimeInterval: s) }

  private func seite(_ js: String, _ s: Double = 5) {
    befehle += 1
    let n = befehle
    try? "\(n)\n\(js)".write(toFile: out + "/befehl.txt", atomically: true, encoding: .utf8)
    for _ in 0..<Int(s * 10) {
      if let m = stand()["befehl"] as? Int, m >= n { return }
      warte(0.1)
    }
    notiz("      (the page does not answer)")
  }

  @MainActor private func punkt(_ app: XCUIApplication, _ x: Double, _ y: Double) -> XCUICoordinate {
    var a = x
    var b = y
    if x < 0 || y < 0 {
      let f = app.frame
      if x < 0 { a = Double(f.width) + x }
      if y < 0 { b = Double(f.height) + y }
    }
    return app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0)).withOffset(CGVector(dx: a, dy: b))
  }

  @MainActor private func zieh(_ app: XCUIApplication, _ v: [Double], _ tempo: Double, _ ruhe: Double) {
    punkt(app, v[0], v[1]).press(
      forDuration: 0.03, thenDragTo: punkt(app, v[2], v[3]), withVelocity: XCUIGestureVelocity(rawValue: CGFloat(tempo)),
      thenHoldForDuration: ruhe)
  }

  @MainActor private func bild(_ name: String) {
    bilder += 1
    let p = out + String(format: "/%02d-", bilder) + name + ".png"
    do { try XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: p)) } catch { notiz("no picture: \(error)") }
  }

  @MainActor private func finde(_ app: XCUIApplication, _ namen: String, _ s: Double) -> XCUIElement? {
    let L = namen.components(separatedBy: "|")
    let ende = Date().addingTimeInterval(s)
    repeat {
      for n in L {
        let q = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR identifier == %@", n, n))
        if q.count > 0 { return q.firstMatch }
      }
      warte(0.3)
    } while Date() < ende
    return nil
  }

  // (an element that is covered ends the whole test when it is asked for a tap: then the place where it stands gets one, and what stands below the screen is pulled up first)
  @MainActor private func druecke(_ app: XCUIApplication, _ e: XCUIElement, _ blaettern: Bool = false) {
    for _ in 0..<3 where blaettern && !e.isHittable {
      app.swipeLeft()
      warte(0.8)
    }
    for _ in 0..<3 where !e.isHittable && e.frame.midY > app.frame.maxY - 30 {
      let f = app.frame
      zieh(app, [Double(f.width) * 0.5, Double(f.height) * 0.8, Double(f.width) * 0.5, Double(f.height) * 0.45], 500, 0.1)
      warte(0.6)
    }
    if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
  }

  // are the bars away? the page says so itself
  @MainActor private func voll(_ app: XCUIApplication) {
    for k in 1...3 {
      if stand()["frei"] as? Bool == true { return notiz("      voll: yes, after \(k - 1) swipes") }
      seite("window.losgehts ? losgehts() : void VOLLBILD.los()")
      warte(0.5)
      let f = app.frame
      let (w, h) = (Double(f.width), Double(f.height))
      zieh(app, [w * 0.5, h * 0.82, w * 0.5, h * 0.36], 700, 0)
      warte(1.4)
      seite("mess('nach dem Wisch')")
    }
    notiz("      voll: " + ((stand()["frei"] as? Bool == true) ? "yes, after 3 swipes" : "NO"))
  }

  @MainActor func testWeg() throws {
    continueAfterFailure = true
    let U = ProcessInfo.processInfo.environment
    out = U["OUT"] ?? out
    let weg = try String(contentsOfFile: U["WEG"] ?? out + "/weg.txt", encoding: .utf8)
    let ende = Double(U["SEK"] ?? "") ?? 420
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    let web = XCUIApplication(bundleIdentifier: "com.apple.webapp")
    var app = safari
    t0 = Date()
    safari.activate()
    notiz("Safari: \(safari.state.rawValue), \(safari.frame)")
    for zeile in weg.components(separatedBy: "\n") {
      let z = zeile.trimmingCharacters(in: .whitespaces)
      if z.isEmpty || z.hasPrefix("#") { continue }
      if Date().timeIntervalSince(t0) > ende {
        notiz("time is up before: " + z)
        break
      }
      notiz(z)
      let w = z.components(separatedBy: " ")
      let rest = w.dropFirst().joined(separator: " ")
      let zahl = w.dropFirst().compactMap { Double($0) }
      switch w[0] {
      case "warte": warte(zahl.first ?? 1)
      case "dreh":
        XCUIDevice.shared.orientation = rest == "links" ? .landscapeLeft : rest == "rechts" ? .landscapeRight : .portrait
        warte(1.6)
      case "bild": bild(rest)
      case "baum":
        bilder += 1
        try? app.debugDescription.write(
          toFile: out + String(format: "/%02d-", bilder) + rest + ".txt", atomically: true, encoding: .utf8)
      case "tipp": if zahl.count > 1 { punkt(app, zahl[0], zahl[1]).tap() }
      case "zieh": if zahl.count > 3 { zieh(app, zahl, zahl.count > 4 ? zahl[4] : 600, zahl.count > 5 ? zahl[5] : 0) }
      case "drueck":
        if let e = finde(app, rest, 4) {
          notiz("      \(e.elementType.rawValue) „\(e.label)“ \(e.frame)")
          druecke(app, e, app === home)
        } else {
          notiz("      NOT THERE")
        }
      case "kneif":
        if let e = finde(app, w.dropFirst(2).joined(separator: " "), 4) {
          let k = zahl.first ?? 2
          e.pinch(withScale: CGFloat(k), velocity: k < 1 ? -2 : 2)
        } else {
          notiz("      NOT THERE")
        }
      case "seite": seite(rest)
      case "lang": seite(w.dropFirst(2).joined(separator: " "), zahl.first ?? 60)
      case "voll": voll(app)
      case "app":
        app = rest == "home" ? home : rest == "web" ? web : safari
        if rest == "safari" { safari.activate() }
      case "taste": XCUIDevice.shared.press(.home)
      default: notiz("      what is that?")
      }
    }
    notiz("through")
    try? "".write(toFile: out + "/fertig", atomically: true, encoding: .utf8)
  }
}

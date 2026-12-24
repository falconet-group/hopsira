# Composite exact brand text and logo over Higgsfield photos (no AI text). Usage: python compose.py 1 [2 3]
import sys, pathlib
from playwright.sync_api import sync_playwright
here = pathlib.Path(__file__).resolve().parent
brand = (here/'../../brand').resolve().as_uri()
CSS = f"""
@font-face {{ font-family: Manrope; src: url("{brand}/fonts/Manrope[wght].ttf"); font-weight: 200 800; }}
* {{ margin:0; padding:0; box-sizing:border-box; }}
body {{ width:1080px; height:1350px; position:relative; overflow:hidden; font-family:Manrope,sans-serif; }}
.bg {{ position:absolute; inset:0; width:1080px; height:1350px; object-fit:cover; }}
.kicker {{ position:absolute; left:110px; top:140px; font-size:28px; font-weight:700; letter-spacing:.16em; color:#FF5A20; }}
.logo {{ position:absolute; right:110px; top:128px; width:180px; }}
"""
POSTS = {
 1: dict(bg='gen/p1b.png', logo='hopsira-logo-color.svg', html="""
   <div class="kicker">SIRA BEKLEME, OTUR</div>
   <h1 style="position:absolute;left:104px;top:200px;font-size:132px;font-weight:800;letter-spacing:-.045em;line-height:.98;color:#111">Hop<span style="color:#FF5A20">!</span><br>Sıran geldi.</h1>
   <p style="position:absolute;left:110px;top:480px;font-size:32px;font-weight:600;color:#6B6B66;line-height:1.35">Siparişin hazır olunca<br>telefonun seni çağırır.</p>
   <svg style="position:absolute;left:0;top:0" width="1080" height="1350" viewBox="0 0 1080 1350"><path d="M 456 610 C 720 640, 930 540, 1090 340" fill="none" stroke="#FF5A20" stroke-width="15" stroke-linecap="round" stroke-dasharray="0 42"/></svg>"""),
 2: dict(bg='gen/p2a.png', logo=None, html="""
   <h1 style="position:absolute;left:60px;right:60px;top:92px;text-align:center;font-size:70px;font-weight:800;letter-spacing:-.03em;line-height:1.04;color:#fff">Kasada bekleme.<br><span style="color:#111">Telefonun çağırsın.</span></h1>
   <div style="position:absolute;left:352px;top:412px;width:376px;height:814px;color:#fff;font-family:Manrope">
     <div style="position:absolute;top:74px;width:100%;text-align:center;font-size:19px;font-weight:600;color:rgba(255,255,255,.78)">Cumartesi, 19 Aralık</div>
     <div style="position:absolute;top:92px;width:100%;text-align:center;font-size:92px;font-weight:700;letter-spacing:-.03em">14:32</div>
     <div style="position:absolute;left:14px;right:14px;top:250px;border-radius:26px;background:rgba(247,246,242,.97);color:#111;padding:16px 18px 20px">
       <div style="display:flex;align-items:center;gap:9px;font-size:15px;font-weight:700;color:#6B6B66">
         <div style="width:30px;height:30px;border-radius:8px;background:#FF5A20;display:flex;align-items:center;justify-content:center"><svg width="17" height="17" viewBox="0 0 40 40"><path d="M8 4v32M8 20a10 9 0 0 1 20 0v3" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/><circle cx="30" cy="33" r="4.5" fill="#fff"/></svg></div>
         HOPSIRA<span style="margin-left:auto;font-weight:600">şimdi</span></div>
       <div style="margin-top:10px;font-size:23px;font-weight:800">Siparişin hazır!</div>
       <div style="margin-top:2px;font-size:18px;font-weight:600;color:#3a3a37">#42 · Tezgâha gelebilirsin.</div>
     </div>
     <div style="position:absolute;left:0;right:0;top:470px;text-align:center;font-size:150px;font-weight:800;letter-spacing:-.05em;color:#FF5A20">#42</div>
     <div style="position:absolute;left:50%;bottom:12px;width:130px;height:5px;margin-left:-65px;border-radius:3px;background:rgba(255,255,255,.85)"></div>
   </div>
   <p style="position:absolute;left:0;right:0;bottom:46px;text-align:center;font-size:28px;font-weight:600;color:#fff">Uygulama yok · Cihaz yok · Bekleme yok</p>
   <svg style="position:absolute;left:0;top:0" width="1080" height="1350" viewBox="0 0 1080 1350"><g fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-dasharray="0 42"><path d="M -10 340 C 70 262, 300 262, 425 388"/><path d="M 655 388 C 760 300, 930 262, 1090 240"/></g></svg>"""),
 3: dict(bg='gen/p3b.png', logo=None, html="""
   <div class="kicker">KAFELER İÇİN</div>
   <img src="BRAND/logo/hopsira-logo-reversed.svg" style="position:absolute;left:110px;top:282px;width:500px">
   <div style="position:absolute;left:110px;top:590px;display:flex;flex-direction:column;gap:26px;color:#fff;font-size:33px;font-weight:700;line-height:1.15">
     <div style="display:flex;align-items:center;gap:18px"><b style="width:54px;height:54px;border-radius:50%;background:#FF5A20;display:flex;align-items:center;justify-content:center;font-size:27px;font-weight:800;flex:none">1</b>QR'ı okut</div>
     <div style="display:flex;align-items:center;gap:18px"><b style="width:54px;height:54px;border-radius:50%;background:#FF5A20;display:flex;align-items:center;justify-content:center;font-size:27px;font-weight:800;flex:none">2</b>Numaranı yaz</div>
     <div style="display:flex;align-items:center;gap:18px"><b style="width:54px;height:54px;border-radius:50%;background:#FF5A20;display:flex;align-items:center;justify-content:center;font-size:27px;font-weight:800;flex:none">3</b><span>Otur, sıran<br>gelince hop!</span></div>
   </div>
   <p style="position:absolute;left:110px;top:1150px;font-size:27px;font-weight:600;line-height:1.35;color:rgba(255,255,255,.62)">Kafeni ekle:<br>profildeki bağlantı</p>
   <div style="position:absolute;left:470px;top:494px;width:422px;height:604px;mix-blend-mode:multiply;display:flex;flex-direction:column;align-items:center;color:#111">
     <img src="BRAND/logo/hopsira-logo-color.svg" style="width:190px;margin-top:52px">
     <img src="QRSRC" style="width:236px;height:236px;margin-top:44px">
     <div style="margin-top:38px;font-size:30px;font-weight:800;letter-spacing:-.02em;text-align:center;line-height:1.15">Okut. Numaranı yaz.<br><span style="color:#FF5A20">Otur.</span></div>
     <div style="margin-top:14px;font-size:17px;font-weight:600;color:#6B6B66;text-align:center">Siparişin hazır olunca telefonun çalar.</div>
   </div>
   <svg style="position:absolute;left:0;top:0" width="1080" height="1350" viewBox="0 0 1080 1350"><path d="M -10 246 C 160 216, 370 190, 456 272" fill="none" stroke="#FF5A20" stroke-width="15" stroke-linecap="round" stroke-dasharray="0 42"/></svg>"""),
}
def render(n):
    p = POSTS[n]
    html = f'<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><style>{CSS}</style></head><body>' \
           f'<img class="bg" src="{(here/p["bg"]).as_uri()}">{p["html"].replace("BRAND",brand).replace("QRSRC",(here/"gen/qr.svg").as_uri())}' + \
           (f'<img class="logo" src="{brand}/logo/{p["logo"]}">' if p["logo"] else '') + '</body></html>'
    f = here/f'post{n}.html'; f.write_text(html, encoding='utf8')
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe")
        pg = b.new_page(viewport={'width':1080,'height':1350}); pg.goto(f.as_uri()); pg.wait_for_timeout(700)
        pg.screenshot(path=str(here/f'hopsira-post-{n}.png')); b.close()
for a in sys.argv[1:]: render(int(a))

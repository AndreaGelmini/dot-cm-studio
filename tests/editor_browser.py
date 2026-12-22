"""Desktop editor regression and small-viewport smoke test. Serve dist on 5174."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import io, json, os, zipfile

HERE=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    p=browser.new_page(locale="it-IT",viewport={"width":1440,"height":920},accept_downloads=True)
    errors=[];external=[];dialogs=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.on("request",lambda req: external.append(req.url) if req.url.startswith(("http://","https://")) and not req.url.startswith("http://127.0.0.1:5174") else None)
    def accept(d): dialogs.append(d.message);d.accept()
    p.on("dialog",accept)
    p.set_default_timeout(12000)
    p.goto("http://127.0.0.1:5174");p.wait_for_selector("canvas")
    def click(n):p.get_by_role("button",name=n,exact=True).first.click()
    def field(name,value):
        f=p.get_by_label(name,exact=True);f.fill(str(value));f.press("Enter")
    def backup():
        # Read the persisted snapshot after the UI's save queue is done.
        # Avoid dozens of consecutive downloads in one context (browser rate limits).
        p.wait_for_function("document.querySelector('header small')?.textContent !== 'Salvataggio…'")
        return p.evaluate("""async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('detihnnt',1);r.onsuccess=()=>ok(r.result);r.onerror=no;});try{const os=db.transaction('projects').objectStore('projects');return await new Promise((ok,no)=>{const a=os.get('currentId');a.onerror=no;a.onsuccess=()=>{const b=os.get(a.result);b.onerror=no;b.onsuccess=()=>ok(b.result);};});}finally{db.close();}}""")
    def download_backup():
        with p.expect_download() as ev:click("Esporta progetto JSON")
        return json.load(open(ev.value.path()))
    def scene():
        return backup()["campaigns"][0]["scenes"][0]
    def byname(sc,name):
        return next(e for e in sc["elements"] if e["name"]==name)
    def point(x,y,w=600,h=400):
        b=p.locator(".konvajs-content").bounding_box()
        return (b["x"]+b["width"]*x/w,b["y"]+b["height"]*y/h)
    click("Nuovo progetto")
    p.fill("[name=name]","Release test")
    p.fill("[name=w]","600");p.fill("[name=h]","400");click("Conferma")
    p.get_by_label("Forme").select_option("rect")
    field("Larghezza",150);field("Altezza",80);field("X",50);field("Y",50)
    # invalid geometry refused and displayed field restored
    field("Larghezza",-10)
    assert p.get_by_label("Larghezza",exact=True).input_value()=="150"
    p.locator('footer button[title="#5ca4ff"]').click()
    assert byname(scene(),"Rettangolo")["fill"]=="#5ca4ff"
    # actual drag on Konva canvas, not through property controls
    p.wait_for_timeout(160)
    x,y=point(120,90);x2,y2=point(150,110)
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x2,y2,steps=8);p.mouse.up()
    p.wait_for_timeout(250)
    r=byname(scene(),"Rettangolo")
    assert abs(r["x"]-80)<3 and abs(r["y"]-70)<3,r
    # actual transformer resize from lower right corner
    p.wait_for_timeout(130)
    x,y=point(r["x"]+r["width"],r["y"]+r["height"]);x2,y2=point(r["x"]+r["width"]+25,r["y"]+r["height"]+15)
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x2,y2,steps=8);p.mouse.up();p.wait_for_timeout(220)
    rr=byname(scene(),"Rettangolo")
    assert rr["width"]>r["width"] and rr["height"]>r["height"],rr
    field("Rotazione °",15);field("Opacità %",70)
    rr=byname(scene(),"Rettangolo");assert rr["rotation"]==15 and abs(rr["opacity"]-.7)<.001
    # add every exposed shape, selection, duplication and remove, undo/redo
    for kind in ["ellipse","triangle","star"]:p.get_by_label("Forme").select_option(kind)
    assert len(scene()["elements"])==4
    click("Duplica elementi");assert len(scene()["elements"])==5
    click("Elimina elementi");assert len(scene()["elements"])==4
    click("Annulla");assert len(scene()["elements"])==5
    click("Ripeti");assert len(scene()["elements"])==4
    # variables, text and variant
    click("Dati");click("Nuova variabile");p.fill("[name=name]","title");p.fill("[name=value]","Hello");click("Conferma")
    click("Aggiungi testo");text=p.get_by_label("Testo del livello")
    text.fill("Titolo: ");text.evaluate("e=>e.setSelectionRange(e.value.length,e.value.length)")
    p.get_by_label("Inserisci variabile").select_option("title")
    assert byname(scene(),"Testo")["text"]=="Titolo: {{title}}"
    click("Nuova variante");p.fill("[name=name]","it-B");click("Conferma")
    field("title","Ciao")
    assert backup()["campaigns"][0]["variants"]["it-B"]["title"]=="Ciao"
    click("Eredita");assert not backup()["campaigns"][0]["variants"]["it-B"]
    click("Copia title");assert backup()["campaigns"][0]["variables"]["title_copia"]=="Hello"
    click("Elimina title_copia");assert "title_copia" not in backup()["campaigns"][0]["variables"]
    # user image upload and binding; corrupted image must not become a resource
    click("Nuova variabile");p.fill("[name=name]","photo");p.fill("[name=value]","soggiorno.png");click("Conferma")
    upload=p.locator('input[accept="image/png,image/webp,image/jpeg,image/gif"]')
    upload.set_input_files(str(HERE/"examples/blog-casa/assets/soggiorno.png"))
    p.get_by_label("Variabile immagine").wait_for()
    p.get_by_label("Variabile immagine").select_option("photo")
    assert byname(scene(),"soggiorno.png")["assetVariable"]=="photo"
    count=len(backup()["resources"])
    upload.set_input_files({"name":"broken.png","mimeType":"image/png","buffer":b"not an image"})
    p.wait_for_timeout(200)
    assert len(backup()["resources"])==count
    # layers visibility/order/group, granular alignment
    click("Livelli");first=scene()["elements"][-1]
    click("Abbassa");assert scene()["elements"][-1]["id"]!=first["id"]
    click("Nascondi");assert any(e.get("hidden") for e in scene()["elements"])
    click("Mostra");assert not any(e.get("hidden") for e in scene()["elements"])
    click("Multi");click("Rettangolo");click("Ellisse")
    click("Raggruppa");sc=scene();assert byname(sc,"Rettangolo")["group"]==byname(sc,"Ellisse")["group"]
    click("Allinea");click("Centro X")
    click("Livelli");click("Separa");assert not byname(scene(),"Rettangolo").get("group")
    click("Multi")
    # scenes and campaigns, copy across campaigns and size
    click("Scene");click("Duplica scena");assert len(backup()["campaigns"][0]["scenes"])==2
    click("Elimina scena");assert len(backup()["campaigns"][0]["scenes"])==1
    click("Copia scena");click("Nuova campagna");p.fill("[name=name]","Another");click("Conferma")
    click("Incolla scena")
    pr=backup();assert len(pr["campaigns"])==2 and len(pr["campaigns"][1]["scenes"])==2
    assert pr["campaigns"][1]["variables"]["title"]=="Hello"
    p.get_by_label("Campagna",exact=True).select_option("0")
    click("Crea scena");p.fill("[name=name]","Poster");p.fill("[name=w]","300");p.fill("[name=h]","200");p.select_option("[name=source]",index=1);click("Conferma")
    click("Proprietà");click("Sfondo multiplo")
    p.select_option("[name=scope]","project");p.fill('form input[name=color]',"#aa5500");p.select_option("[name=transparency]","yes");click("Conferma")
    assert all(s["background"]=="#aa5500" and s["transparent"] for c in backup()["campaigns"] for s in c["scenes"])
    # import CSV, save records, all scenes -> four assets, checked after reopening
    click("Genera in serie")
    p.locator('input[multiple][type="file"]').set_input_files(str(HERE/"examples/blog-casa/assets/cucina.png"))
    p.wait_for_timeout(250)
    p.locator('input[accept=".csv,.json"]').set_input_files({"name":"records.csv","mimeType":"text/csv","buffer":b"title,slug,photo\nOne,one,soggiorno.png\nTwo,two,cucina.png\n"})
    p.get_by_text("2 immagini da 2 record").wait_for()
    p.get_by_label("Template da generare").select_option("")
    p.get_by_text("4 immagini da 2 record").wait_for()
    click("Salva record")
    with p.expect_download() as ev:click("Genera ZIP")
    z=zipfile.ZipFile(ev.value.path());m=json.loads(z.read("manifest.json"))
    assert len(m["files"])==4
    assert {(x["width"],x["height"]) for x in m["files"]}=={(600,400),(300,200)}
    assert all(Image.open(io.BytesIO(z.read(x["name"]))).size==(x["width"],x["height"]) for x in m["files"])
    p.get_by_role("dialog").wait_for(state="hidden")
    pr=download_backup();assert pr["campaigns"][0]["records"][1]["title"]=="Two"
    # valid import copy, malformed import refusal
    p.locator('input[accept=".json"]').set_input_files({"name":"backup.json","mimeType":"application/json","buffer":json.dumps(pr).encode()})
    p.wait_for_function("document.querySelector('header select').selectedOptions[0].textContent.includes('importato')")
    imported=backup();assert imported["id"]!=pr["id"]
    p.locator('input[accept=".json"]').set_input_files({"name":"invalid.json","mimeType":"application/json","buffer":b'{"schemaVersion":999}'})
    p.wait_for_timeout(250);assert backup()["id"]==imported["id"]
    # a corrupt archive entry cannot hide other valid projects
    p.evaluate("""async()=>{const db=await new Promise(r=>{let q=indexedDB.open('detihnnt',1);q.onsuccess=()=>r(q.result)});await new Promise(r=>{const t=db.transaction('projects','readwrite');t.objectStore('projects').put({broken:true},'broken');t.oncomplete=r;});db.close();}""")
    p.reload();p.wait_for_selector("canvas");assert backup()["id"]==imported["id"]
    # unused missing local image must not break a valid static scene export.
    imported["resources"].append({"id":"missing-unused","name":"unused.png","kind":"image","mime":"image/png","path":"assets/unused.png"})
    p.locator('input[accept=".json"]').set_input_files({"name":"unused.json","mimeType":"application/json","buffer":json.dumps(imported).encode()})
    p.wait_for_function("document.querySelector('header select').selectedOptions[0].textContent.includes('importato · importato')")
    click("Esporta immagine")
    with p.expect_download() as ev:click("Scarica immagine")
    assert Image.open(ev.value.path()).size==(600,400)
    # Regression: Transformer sends dragend on multiple attached nodes. Exactly one delta.
    click("Nuovo progetto");p.fill("[name=name]","Multi drag");p.fill("[name=w]","600");p.fill("[name=h]","400");click("Conferma")
    for kind,x,y in [("rect",50,50),("ellipse",180,100)]:
        p.get_by_label("Forme").select_option(kind);field("X",x);field("Y",y);field("Larghezza",80);field("Altezza",60)
    click("Livelli");click("Multi");click("Rettangolo")
    p.wait_for_timeout(200)
    before=scene()
    x,y=point(90,80);xx,yy=point(120,100)
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(xx,yy,steps=8);p.mouse.up();p.wait_for_timeout(250)
    after=scene()
    for a,b in zip(before["elements"],after["elements"]):
        assert abs(b["x"]-a["x"]-30)<3 and abs(b["y"]-a["y"]-20)<3,(a,b)
    p.keyboard.press("Control+z")
    restored=scene()
    assert [(e["x"],e["y"]) for e in restored["elements"]]==[(e["x"],e["y"]) for e in before["elements"]]
    # mobile responsive smoke; no horizontal page overflow and app remains operable
    p.set_viewport_size({"width":390,"height":844})
    p.wait_for_timeout(200)
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+2")
    click("Genera in serie");p.get_by_role("dialog").wait_for()
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+2")
    assert not errors,errors
    assert not external,external
    print("Editor: pointer drag/resize, forms, shapes, text binding, variants, layers, group/align, undo/redo, projects, campaigns, bulk, CSV batch, import, persistence, unused assets, mobile smoke OK")
    browser.close()

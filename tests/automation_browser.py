"""Optional Chromium end-to-end checks; serve dist on port 5174. Uses OPFS as
a test directory handle, not the native desktop permission picker."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import os,json,zipfile,io,base64
here=Path(__file__).resolve().parents[1]
sample=json.loads((here/"examples/blog-casa/project.json").read_text())
assets={r["path"].split("/")[-1]:base64.b64encode((here/"examples/blog-casa"/r["path"]).read_bytes()).decode() for r in sample["resources"]}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    p=browser.new_page(locale="it-IT",viewport={"width":1440,"height":920},accept_downloads=True)
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.on("dialog",lambda d:d.accept())
    p.set_default_timeout(12000)
    p.goto("http://127.0.0.1:5174")
    p.wait_for_selector("canvas")
    def click(n): p.get_by_role("button",name=n,exact=True).first.click()
    p.evaluate("""async ({sample,assets})=>{
      const dir=await navigator.storage.getDirectory();
      window.showDirectoryPicker=async()=>dir;
      window.testProject=sample;
      window.writeTest=async p=>{const h=await dir.getFileHandle("project.json",{create:true}); const w=await h.createWritable();await w.write(JSON.stringify(p,null,2));await w.close();};
      await window.writeTest(sample);
      const a=await dir.getDirectoryHandle("assets",{create:true});
      for(const [name,data] of Object.entries(assets)){const f=await a.getFileHandle(name,{create:true});const w=await f.createWritable();await w.write(Uint8Array.from(atob(data),c=>c.charCodeAt(0)));await w.close();}
    }""",{"sample":sample,"assets":assets})
    click("Collega cartella")
    click("Collega progetto")
    p.wait_for_function("document.querySelector('header select').selectedOptions[0].textContent.includes('Abitare')")
    p.wait_for_selector("canvas")
    click("Genera in serie")
    p.get_by_text("5 immagini da 5 record").wait_for()
    p.get_by_alt_text("Risultato record 1").wait_for()
    click("Anteprima record 3")
    p.get_by_alt_text("Risultato record 3").wait_for()
    with p.expect_download() as ev: click("Genera ZIP")
    z=zipfile.ZipFile(ev.value.path())
    manifest=json.loads(z.read("manifest.json"))
    assert len(manifest["files"])==5
    results=[Image.open(io.BytesIO(z.read(x["name"]))).convert("RGBA") for x in manifest["files"]]
    assert all(im.size==(1200,630) for im in results)
    assert results[0].tobytes()!=results[1].tobytes()
    print("Five distinct 1200×630 PNGs, manifest OK")
    p.get_by_role("dialog").wait_for(state="hidden")
    # Change JSON from the other writer, wait for the watch.
    p.evaluate("""async()=>{window.testProject.campaigns[0].variables.title="AGENT UPDATE";window.testProject.revision++; await window.writeTest(window.testProject);}""")
    p.get_by_text("Aggiornato dalla cartella").wait_for()
    click("Dati")
    p.get_by_display_value("AGENT UPDATE").wait_for() if hasattr(p,"get_by_display_value") else p.wait_for_function("[...document.querySelectorAll('input')].some(i=>i.value==='AGENT UPDATE')")
    click("Proprietà")
    p.get_by_text("Sfondo trasparente",exact=True).click()
    click("Salva nella cartella")
    p.wait_for_function("""async()=>{const d=await navigator.storage.getDirectory();const f=await (await d.getFileHandle('project.json')).getFile();return JSON.parse(await f.text()).campaigns[0].scenes[0].transparent===true}""")
    for fmt in ["png","jpeg","webp"]:
      click("Esporta immagine")
      p.get_by_label("Formato immagine").select_option(fmt)
      with p.expect_download() as ev: click("Scarica immagine")
      im=Image.open(ev.value.path())
      assert im.size==(1200,630)
      assert im.format.lower()==fmt
      assert (im.convert("RGBA").getpixel((0,0))[3]==0)==(fmt!="jpeg")
    print("PNG/WebP alpha and JPEG matte checked")
    # Conflict: a local edit and an external write, then no overwrite.
    p.get_by_text("Sfondo trasparente",exact=True).click()
    p.evaluate("""async()=>{window.testProject.name="Agent conflict";window.testProject.revision+=3;await window.writeTest(window.testProject);}""")
    p.get_by_text("Conflitto · modifiche esterne e locali").wait_for()
    click("Salva nella cartella")
    assert p.evaluate("""async()=>{const d=await navigator.storage.getDirectory();const f=await (await d.getFileHandle('project.json')).getFile();return JSON.parse(await f.text()).name}""")=="Agent conflict"
    click("Ricarica da disco")
    p.wait_for_function("document.querySelector('header select').selectedOptions[0].textContent.includes('Agent conflict')")
    assert not errors,errors
    print("Folder reload, explicit save, conflict rejection and recovery checked")
    browser.close()

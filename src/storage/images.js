import { id } from "../core/model.ts";
export async function importImages(files) {
  return Promise.all(
    files.map(async (file) => {
      if (file.size > 8e6 || !/^image\/(png|jpeg|webp|gif)$/.test(file.type))
        throw Error("Use PNG, JPEG, WebP or GIF up to 8 MB.");
      const dataUrl = await new Promise((ok, no) => {
        const reader = new FileReader();
        reader.onload = () => ok(reader.result);
        reader.onerror = () => no(Error("Image read failed"));
        reader.readAsDataURL(file);
      });
      const image = new Image();
      image.src = dataUrl;
      try {
        await image.decode();
      } catch {
        throw Error("Invalid image: " + file.name);
      }
      return {
        id: id(),
        name: file.name,
        mime: file.type,
        kind: "image",
        dataUrl,
      };
    }),
  );
}

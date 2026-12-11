declare module "docxtemplater-image-module-free" {
  export interface ImageModuleOptions {
    centered?: boolean;
    fileType?: "docx" | "pptx";
    getImage: (tagValue: string, tagName: string) => Buffer | Uint8Array | Promise<Buffer | Uint8Array>;
    getSize: (
      img: Buffer | Uint8Array,
      tagValue: string,
      tagName: string
    ) => [number, number] | Promise<[number, number]>;
    setParser?: (placeHolderContent: string) => unknown;
  }

  export default class ImageModule {
    name: string;
    constructor(options: ImageModuleOptions);
  }
}

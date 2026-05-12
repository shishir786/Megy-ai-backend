declare module "html-pdf-node" {
  export interface PdfFileOptions {
    content: string;
  }

  export interface PdfGenerateOptions {
    format?: string;
    landscape?: boolean;
    printBackground?: boolean;
    margin?: {
      top?: string;
      right?: string;
      bottom?: string;
      left?: string;
    };
  }

  export function generatePdf(
    file: PdfFileOptions,
    options?: PdfGenerateOptions,
  ): Promise<Buffer>;

  const htmlPdfNode: {
    generatePdf: typeof generatePdf;
  };

  export default htmlPdfNode;
}

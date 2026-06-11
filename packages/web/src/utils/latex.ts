import type { MathDocument } from 'mathjax-full/js/core/MathDocument';
import type { LiteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor';
import type { LiteElement } from 'mathjax-full/js/adaptors/lite/Element';
import type { LiteText } from 'mathjax-full/js/adaptors/lite/Text';

interface MathJaxInstance {
  html: MathDocument<LiteElement, LiteText, unknown>;
  adaptor: LiteAdaptor;
}

let mathjaxInstance: MathJaxInstance | null = null;

async function getMathJax(): Promise<MathJaxInstance> {
  if (mathjaxInstance) return mathjaxInstance;

  const [{ mathjax }, { TeX }, { SVG }, { liteAdaptor }, { RegisterHTMLHandler }, { AllPackages }] = await Promise.all([
    import('mathjax-full/js/mathjax'),
    import('mathjax-full/js/input/tex'),
    import('mathjax-full/js/output/svg'),
    import('mathjax-full/js/adaptors/liteAdaptor'),
    import('mathjax-full/js/handlers/html'),
    import('mathjax-full/js/input/tex/AllPackages')
  ]);

  const adaptor = liteAdaptor();
  RegisterHTMLHandler(adaptor);

  const tex = new TeX({ packages: AllPackages });
  const svg = new SVG({ fontCache: 'local' });
  const html = mathjax.document('', {
    InputJax: tex,
    OutputJax: svg
  }) as MathDocument<LiteElement, LiteText, unknown>;

  mathjaxInstance = { html, adaptor };
  return mathjaxInstance;
}

export const renderLaTeXToDataURL = async (latex: string, color: string): Promise<{ url: string, width: number, height: number }> => {
  const { html, adaptor } = await getMathJax();
  
  return new Promise((resolve) => {
    const sanitized = latex.replace(/\\sqrt\((.*?)\)/g, '\\sqrt{$1}');
    
    const targetEm = 24;
    const renderScale = 4;
    const em = targetEm * renderScale;
    const ex = em / 2;

    const node = html.convert(sanitized, {
      display: true,
      em: em,
      ex: ex,
      containerWidth: 80 * em
    }) as LiteElement;

    const svgString = adaptor.innerHTML(node);
    
    const widthMatch = svgString.match(/width="([\d.]+)ex"/);
    const heightMatch = svgString.match(/height="([\d.]+)ex"/);
    
    const w = widthMatch ? parseFloat(widthMatch[1]) * ex : 100;
    const h = heightMatch ? parseFloat(heightMatch[1]) * ex : 100;

    const coloredSvg = svgString
      .replace(/<svg/, `<svg fill="${color}" stroke="${color}"`)
      .replace(/width="[\d.]+ex"/, `width="${w}"`)
      .replace(/height="[\d.]+ex"/, `height="${h}"`);

    const blob = new Blob([coloredSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    resolve({ url, width: w, height: h });
  });
};

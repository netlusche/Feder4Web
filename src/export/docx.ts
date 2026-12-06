import { zipSync, strToU8 } from 'fflate';
import { t } from '../i18n';
import { TASK_BOX, xml, diagramSizeCm, type Block, type Inline, type OfficeDoc, type Align } from './office';

/**
 * Word (.docx, Office Open XML) from the document model.
 * Built-in style ids (Heading1 …, Quote, Hyperlink) so Word shows them under its own,
 * localised names ("Überschrift 1") and can build a table of contents from the headings.
 * Page: A4 with 20 mm margins, like the PDF export.
 */

const W_NS =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
  'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const TEXT_WIDTH = 11906 - 2 * 1134; // A4 width minus margins, in twips

interface Ctx {
  rels: string[]; // hyperlink relationships
  nums: { id: number; abstract: number; start: number; level: number }[];
  usedNotes: Set<number>;
  notes: Set<number>;
  /** Diagram pictures in word/media/. */
  images: Uint8Array[];
}

const EMU_PER_CM = 360000;

/** An inline picture (DrawingML) for a diagram, centred in its own paragraph. */
function picture(png: Uint8Array, width: number, height: number, ctx: Ctx, label: string): string {
  ctx.images.push(png);
  const n = ctx.images.length;
  const size = diagramSizeCm(width, height);
  const cx = Math.round(size.w * EMU_PER_CM);
  const cy = Math.round(size.h * EMU_PER_CM);
  return (
    '<w:p><w:pPr><w:pStyle w:val="Diagram"/></w:pPr><w:r><w:drawing>' +
    `<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/>` +
    `<wp:docPr id="${n}" name="${xml(label)} ${n}" descr="${xml(label)}"/>` +
    '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>' +
    `<pic:nvPicPr><pic:cNvPr id="${n}" name="diagram-${n}.png"/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip r:embed="rIdImg${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
    '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
  );
}

function run(span: Inline, ctx: Ctx): string {
  if ('break' in span) return '<w:r><w:br/></w:r>';
  if ('footnote' in span) {
    // A note can be referenced once; a second reference shows its number only.
    if (ctx.usedNotes.has(span.footnote) || !ctx.notes.has(span.footnote)) {
      return `<w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:t>${span.footnote}</w:t></w:r>`;
    }
    ctx.usedNotes.add(span.footnote);
    return `<w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteReference w:id="${span.footnote}"/></w:r>`;
  }
  const props =
    (span.code ? '<w:rStyle w:val="VerbatimChar"/>' : span.link ? '<w:rStyle w:val="Hyperlink"/>' : '') +
    (span.bold ? '<w:b/><w:bCs/>' : '') +
    (span.italic ? '<w:i/><w:iCs/>' : '') +
    (span.strike ? '<w:strike/>' : '');
  const r = `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}<w:t xml:space="preserve">${xml(span.text)}</w:t></w:r>`;
  if (!span.link) return r;
  ctx.rels.push(span.link);
  return `<w:hyperlink r:id="rIdLink${ctx.rels.length}" w:history="1">${r}</w:hyperlink>`;
}

function runs(list: Inline[], ctx: Ctx): string {
  return list.map((s) => run(s, ctx)).join('');
}

function para(style: string | null, content: string, extraPPr = ''): string {
  const pPr = (style ? `<w:pStyle w:val="${style}"/>` : '') + extraPPr;
  return `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${content}</w:p>`;
}

const JC: Record<Align, string> = { left: '', center: '<w:jc w:val="center"/>', right: '<w:jc w:val="right"/>', '': '' };

interface Where {
  quote: boolean;
  /** List depth of the enclosing item (−1 outside lists). */
  depth: number;
  /** Numbering for the first paragraph of a list item. */
  numPr?: string;
  /** Prefix for the first paragraph (task box). */
  prefix?: string;
  /** Inside a footnote: footnote style, the first paragraph starts with the number. */
  footnote?: boolean;
}

const FOOTNOTE_MARK = '<w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteRef/></w:r><w:r><w:t xml:space="preserve"> </w:t></w:r>';

function blocks(list: Block[], ctx: Ctx, where: Where): string {
  let out = '';
  list.forEach((block, index) => {
    const first = index === 0;
    const indent = where.depth >= 0 ? `<w:ind w:left="${720 * (where.depth + 1)}"/>` : '';
    switch (block.type) {
      case 'heading':
        out += para(`Heading${block.level}`, runs(block.inlines, ctx));
        break;
      case 'paragraph': {
        const style = where.footnote ? 'FootnoteText' : where.quote ? 'Quote' : where.depth >= 0 ? 'ListParagraph' : null;
        const pre = (first && where.footnote && where.depth < 0 ? FOOTNOTE_MARK : '') + (first && where.prefix ? run({ text: where.prefix }, ctx) : '');
        const pPr = first && where.numPr ? where.numPr : indent;
        out += para(style, pre + runs(block.inlines, ctx), pPr);
        break;
      }
      case 'list': {
        const depth = where.depth + 1;
        let numId = 1; // shared bullet numbering
        if (block.ordered) {
          numId = ctx.nums.length + 2; // 1 = bullets, ordered instances from 2
          ctx.nums.push({ id: numId, abstract: 2, start: block.start, level: Math.min(depth, 8) });
        }
        for (const item of block.items) {
          const numPr = `<w:numPr><w:ilvl w:val="${Math.min(depth, 8)}"/><w:numId w:val="${numId}"/></w:numPr>`;
          out += blocks(item.blocks.length ? item.blocks : [{ type: 'paragraph', inlines: [] }], ctx, {
            quote: where.quote,
            footnote: where.footnote,
            depth,
            numPr,
            prefix: item.task ? TASK_BOX[item.task] : undefined,
          });
        }
        break;
      }
      case 'quote':
        out += blocks(block.blocks, ctx, { ...where, quote: true, numPr: undefined, prefix: undefined });
        break;
      case 'diagram':
        // Pictures live in document.xml only; inside footnotes a diagram stays its source code.
        if (block.image && !where.footnote) {
          out += picture(block.image.png, block.image.width, block.image.height, ctx, t('preview.diagram'));
          break;
        }
        out += blocks([{ type: 'code', text: block.code }], ctx, where);
        break;
      case 'code': {
        const lines = block.text.split('\n').map((line) =>
          line
            .split('\t')
            .map((part) => `<w:t xml:space="preserve">${xml(part)}</w:t>`)
            .join('<w:tab/>'),
        );
        out += para('SourceCode', `<w:r>${lines.join('<w:br/>')}</w:r>`, indent);
        break;
      }
      case 'rule':
        out += para('HorizontalRule', '');
        break;
      case 'table': {
        const cols = Math.max(block.header.length, ...block.rows.map((r) => r.length), 1);
        const width = Math.floor(TEXT_WIDTH / cols);
        const cell = (content: Inline[], i: number, head: boolean) =>
          `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${head ? '<w:shd w:val="clear" w:color="auto" w:fill="F6F5F4"/>' : ''}</w:tcPr>` +
          para(head ? 'TableHeading' : 'TableContents', runs(content, ctx), JC[block.align[i] ?? '']) +
          '</w:tc>';
        const row = (cells: Inline[][], head: boolean) => {
          const filled = Array.from({ length: cols }, (_, i) => cells[i] ?? []);
          return `<w:tr>${head ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${filled.map((c, i) => cell(c, i, head)).join('')}</w:tr>`;
        };
        out +=
          `<w:tbl><w:tblPr><w:tblStyle w:val="FederTable"/><w:tblW w:w="5000" w:type="pct"/></w:tblPr>` +
          `<w:tblGrid>${`<w:gridCol w:w="${width}"/>`.repeat(cols)}</w:tblGrid>` +
          (block.header.length ? row(block.header, true) : '') +
          block.rows.map((r) => row(r, false)).join('') +
          '</w:tbl>' +
          para(null, ''); // Word needs a paragraph between tables and keeps some space after them
        break;
      }
    }
  });
  return out;
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles ${W_NS}>
<w:docDefaults>
<w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="de-DE"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="288" w:lineRule="auto"/></w:pPr></w:pPrDefault>
</w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
${[1, 2, 3, 4, 5, 6]
  .map(
    (n) =>
      `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="9"/><w:qFormat/>` +
      `<w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="${n === 1 ? 360 : 280}" w:after="120"/><w:outlineLvl w:val="${n - 1}"/></w:pPr>` +
      `<w:rPr><w:b/><w:bCs/><w:color w:val="1E1E1E"/><w:sz w:val="${[40, 32, 26, 24, 22, 22][n - 1]}"/><w:szCs w:val="${[40, 32, 26, 24, 22, 22][n - 1]}"/></w:rPr></w:style>`,
  )
  .join('\n')}
<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="29"/><w:qFormat/>
<w:pPr><w:pBdr><w:left w:val="single" w:sz="24" w:space="8" w:color="3584E4"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="F0F5FC"/><w:ind w:left="284" w:right="284"/></w:pPr></w:style>
<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="34"/><w:qFormat/><w:pPr><w:spacing w:after="60"/><w:contextualSpacing/></w:pPr></w:style>
<w:style w:type="paragraph" w:customStyle="1" w:styleId="SourceCode"><w:name w:val="Source Code"/><w:basedOn w:val="Normal"/>
<w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F6F5F4"/><w:spacing w:before="60" w:after="200" w:line="240" w:lineRule="auto"/><w:ind w:left="113" w:right="113"/></w:pPr>
<w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="19"/><w:szCs w:val="19"/></w:rPr></w:style>
<w:style w:type="character" w:customStyle="1" w:styleId="VerbatimChar"><w:name w:val="Verbatim Char"/><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="20"/><w:shd w:val="clear" w:color="auto" w:fill="F6F5F4"/></w:rPr></w:style>
<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:uiPriority w:val="99"/><w:rPr><w:color w:val="1C71D8"/><w:u w:val="single"/></w:rPr></w:style>
<w:style w:type="paragraph" w:customStyle="1" w:styleId="Diagram"><w:name w:val="Diagram"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="240" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr></w:style>
<w:style w:type="paragraph" w:customStyle="1" w:styleId="HorizontalRule"><w:name w:val="Horizontal Rule"/><w:basedOn w:val="Normal"/><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="DEDDDA"/></w:pBdr><w:spacing w:before="120" w:after="240"/></w:pPr></w:style>
<w:style w:type="paragraph" w:customStyle="1" w:styleId="TableContents"><w:name w:val="Table Contents"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr></w:style>
<w:style w:type="paragraph" w:customStyle="1" w:styleId="TableHeading"><w:name w:val="Table Heading"/><w:basedOn w:val="TableContents"/><w:rPr><w:b/><w:bCs/></w:rPr></w:style>
<w:style w:type="table" w:customStyle="1" w:styleId="FederTable"><w:name w:val="Feder Table"/><w:tblPr><w:tblBorders>
<w:top w:val="single" w:sz="4" w:space="0" w:color="DEDDDA"/><w:left w:val="single" w:sz="4" w:space="0" w:color="DEDDDA"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="DEDDDA"/><w:right w:val="single" w:sz="4" w:space="0" w:color="DEDDDA"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="DEDDDA"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="DEDDDA"/>
</w:tblBorders><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
<w:style w:type="paragraph" w:styleId="FootnoteText"><w:name w:val="footnote text"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="99"/><w:pPr><w:spacing w:after="40" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:style>
<w:style w:type="character" w:styleId="FootnoteReference"><w:name w:val="footnote reference"/><w:uiPriority w:val="99"/><w:rPr><w:vertAlign w:val="superscript"/></w:rPr></w:style>
</w:styles>`;

function numbering(nums: Ctx['nums']): string {
  const bullets = ['•', '◦', '▪'];
  const formats = ['decimal', 'lowerLetter', 'lowerRoman'];
  const level = (i: number, ordered: boolean) =>
    `<w:lvl w:ilvl="${i}"><w:start w:val="1"/>` +
    (ordered
      ? `<w:numFmt w:val="${formats[i % 3]}"/><w:lvlText w:val="%${i + 1}."/>`
      : `<w:numFmt w:val="bullet"/><w:lvlText w:val="${bullets[i % 3]}"/>`) +
    `<w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 * (i + 1)}" w:hanging="360"/></w:pPr>` +
    (ordered ? '' : '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/></w:rPr>') +
    '</w:lvl>';
  const abstract = (id: number, ordered: boolean) =>
    `<w:abstractNum w:abstractNumId="${id}"><w:multiLevelType w:val="hybridMultilevel"/>${Array.from({ length: 9 }, (_, i) => level(i, ordered)).join('')}</w:abstractNum>`;
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:numbering ${W_NS}>` +
    abstract(1, false) +
    abstract(2, true) +
    '<w:num w:numId="1"><w:abstractNumId w:val="1"/></w:num>' +
    nums
      .map(
        (n) =>
          `<w:num w:numId="${n.id}"><w:abstractNumId w:val="${n.abstract}"/>` +
          `<w:lvlOverride w:ilvl="${n.level}"><w:startOverride w:val="${n.start}"/></w:lvlOverride></w:num>`,
      )
      .join('') +
    '</w:numbering>'
  );
}

export function buildDocx(doc: OfficeDoc, language: string): Uint8Array {
  const ctx: Ctx = { rels: [], nums: [], usedNotes: new Set(), notes: new Set(doc.footnotes.keys()), images: [] };
  const body = blocks(doc.blocks, ctx, { quote: false, depth: -1 });
  // Every part has its own relationships: links in footnotes are listed in footnotes.xml.rels.
  const bodyLinks = ctx.rels;
  ctx.rels = [];

  const notes = [...doc.footnotes]
    .filter(([id]) => ctx.usedNotes.has(id))
    .map(([id, content]) => {
      // A footnote starts with a paragraph that carries the number.
      const body = content[0]?.type === 'paragraph' ? content : [{ type: 'paragraph' as const, inlines: [] }, ...content];
      const inner = blocks(body, ctx, { quote: false, depth: -1, footnote: true });
      return `<w:footnote w:id="${id}">${inner}</w:footnote>`;
    })
    .join('');
  const noteLinks = ctx.rels;

  const document =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document ${W_NS}><w:body>${body}` +
    '<w:sectPr><w:footnotePr><w:numFmt w:val="decimal"/></w:footnotePr><w:pgSz w:w="11906" w:h="16838"/>' +
    '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>' +
    '</w:body></w:document>';

  const footnotes =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:footnotes ${W_NS}>` +
    '<w:footnote w:type="separator" w:id="-1"><w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:separator/></w:r></w:p></w:footnote>' +
    '<w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>' +
    notes +
    '</w:footnotes>';

  const settings =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:settings ${W_NS}>` +
    '<w:defaultTabStop w:val="708"/><w:footnotePr><w:footnote w:id="-1"/><w:footnote w:id="0"/></w:footnotePr>' +
    '<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat>' +
    '</w:settings>';

  const linkRels = (links: string[]) =>
    links
      .map((href, i) => `<Relationship Id="rIdLink${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${xml(href)}" TargetMode="External"/>`)
      .join('');

  const docRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '<Relationship Id="rIdNumbering" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>' +
    '<Relationship Id="rIdFootnotes" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footnotes" Target="footnotes.xml"/>' +
    '<Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' +
    linkRels(bodyLinks) +
    ctx.images
      .map((_, i) => `<Relationship Id="rIdImg${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/diagram-${i + 1}.png"/>`)
      .join('') +
    '</Relationships>';

  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const core =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
    'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
    `<dc:title>${xml(doc.title)}</dc:title><dc:creator>Feder4Web</dc:creator>` +
    `<dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>` +
    '</cp:coreProperties>';

  const files: Record<string, string> = {
    '[Content_Types].xml':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="png" ContentType="image/png"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' +
      '<Override PartName="/word/footnotes.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml"/>' +
      '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '</Types>',
    '_rels/.rels':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
      '</Relationships>',
    'docProps/core.xml': core,
    'word/document.xml': document,
    'word/styles.xml': STYLES.replace('w:val="de-DE"', `w:val="${language}"`),
    'word/numbering.xml': numbering(ctx.nums),
    'word/footnotes.xml': footnotes,
    'word/settings.xml': settings,
    'word/_rels/document.xml.rels': docRels,
  };
  if (noteLinks.length) {
    files['word/_rels/footnotes.xml.rels'] =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      linkRels(noteLinks) +
      '</Relationships>';
  }
  const zipped: Record<string, Uint8Array> = {};
  for (const [name, content] of Object.entries(files)) zipped[name] = strToU8(content);
  ctx.images.forEach((png, i) => {
    zipped[`word/media/diagram-${i + 1}.png`] = png;
  });
  return zipSync(zipped, { level: 6 });
}

import { zipSync, strToU8 } from 'fflate';
import { t } from '../i18n';
import { TASK_BOX, xml, diagramSizeCm, type Block, type Inline, type OfficeDoc, type Span, type Align } from './office';

/**
 * OpenDocument Text (.odt) from the document model, with real paragraph styles
 * ("Heading 1", "Quotations", "Preformatted Text", "Footnote"), lists, tables and footnotes.
 * Page: A4 with 20 mm margins, like the PDF export.
 */

const NS =
  'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" ' +
  'xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" ' +
  'xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" ' +
  'xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" ' +
  'xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" ' +
  'xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" ' +
  'xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" ' +
  'xmlns:xlink="http://www.w3.org/1999/xlink" ' +
  'xmlns:dc="http://purl.org/dc/elements/1.1/" ' +
  'xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" ' +
  'office:version="1.3"';

interface Ctx {
  /** Automatic text styles for combinations of bold/italic/strike/code. */
  spanStyles: Map<string, string>;
  /** Automatic paragraph styles for aligned table cells. */
  cellStyles: Map<string, string>;
  footnotes: Map<number, Block[]>;
  usedNotes: Set<number>;
  tables: number;
  /** Diagram pictures in Pictures/. */
  images: Uint8Array[];
}

/** ODF collapses runs of spaces and drops leading ones: encode them explicitly. */
function text(s: string): string {
  return xml(s)
    .replace(/\t/g, '<text:tab/>')
    .replace(/^ +/, (m) => `<text:s text:c="${m.length}"/>`)
    .replace(/ {2,}/g, (m) => ` <text:s text:c="${m.length - 1}"/>`);
}

function spanStyle(span: Span, ctx: Ctx): string | null {
  const key = `${span.code ? 'c' : ''}${span.bold ? 'b' : ''}${span.italic ? 'i' : ''}${span.strike ? 's' : ''}`;
  if (!key) return null;
  if (key === 'c') return 'Source_20_Text';
  if (!ctx.spanStyles.has(key)) ctx.spanStyles.set(key, `T_${key}`);
  return ctx.spanStyles.get(key)!;
}

function inline(span: Inline, ctx: Ctx): string {
  if ('break' in span) return '<text:line-break/>';
  if ('footnote' in span) {
    const id = span.footnote;
    if (ctx.usedNotes.has(id) || !ctx.footnotes.has(id)) {
      return `<text:span text:style-name="T_sup">${id}</text:span>`; // a second reference to the same note
    }
    ctx.usedNotes.add(id);
    const body = blocks(ctx.footnotes.get(id)!, ctx, { quote: false, para: 'Footnote' });
    return `<text:note text:id="ftn${id}" text:note-class="footnote"><text:note-citation>${id}</text:note-citation><text:note-body>${body}</text:note-body></text:note>`;
  }
  const style = spanStyle(span, ctx);
  let out = text(span.text);
  if (style) out = `<text:span text:style-name="${style}">${out}</text:span>`;
  if (span.link) out = `<text:a xlink:type="simple" xlink:href="${xml(span.link)}" text:style-name="Internet_20_link" text:visited-style-name="Visited_20_Internet_20_Link">${out}</text:a>`;
  return out;
}

const inlines = (list: Inline[], ctx: Ctx) => list.map((s) => inline(s, ctx)).join('');

interface Where {
  quote: boolean;
  /** Paragraph style override (footnotes, list items). */
  para?: string;
  prefix?: string;
}

function blocks(list: Block[], ctx: Ctx, where: Where): string {
  let out = '';
  list.forEach((block, index) => {
    switch (block.type) {
      case 'heading':
        out += `<text:h text:style-name="Heading_20_${block.level}" text:outline-level="${block.level}">${inlines(block.inlines, ctx)}</text:h>`;
        break;
      case 'paragraph': {
        const style = where.quote ? 'Quotations' : where.para ?? 'Text_20_body';
        const pre = index === 0 && where.prefix ? text(where.prefix) : '';
        out += `<text:p text:style-name="${style}">${pre}${inlines(block.inlines, ctx)}</text:p>`;
        break;
      }
      case 'list': {
        out += `<text:list text:style-name="${block.ordered ? 'L_Number' : 'L_Bullet'}">`;
        block.items.forEach((item, i) => {
          const start = block.ordered && i === 0 && block.start !== 1 ? ` text:start-value="${block.start}"` : '';
          const content = item.blocks.length ? item.blocks : [{ type: 'paragraph' as const, inlines: [] }];
          const para = where.para === 'Footnote' ? 'Footnote' : 'List_20_Contents';
          out += `<text:list-item${start}>${blocks(content, ctx, { quote: where.quote, para, prefix: item.task ? TASK_BOX[item.task] : undefined })}</text:list-item>`;
        });
        out += '</text:list>';
        break;
      }
      case 'quote':
        out += blocks(block.blocks, ctx, { ...where, quote: true, prefix: undefined });
        break;
      case 'diagram': {
        if (!block.image) {
          out += blocks([{ type: 'code', text: block.code }], ctx, where);
          break;
        }
        ctx.images.push(block.image.png);
        const n = ctx.images.length;
        const size = diagramSizeCm(block.image.width, block.image.height);
        out +=
          `<text:p text:style-name="Diagram"><draw:frame draw:name="${xml(t('preview.diagram'))} ${n}" draw:style-name="DiagramFrame" text:anchor-type="as-char" ` +
          `svg:width="${size.w.toFixed(3)}cm" svg:height="${size.h.toFixed(3)}cm" draw:z-index="0">` +
          `<draw:image xlink:href="Pictures/diagram-${n}.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/>` +
          '</draw:frame></text:p>';
        break;
      }
      case 'code':
        out += `<text:p text:style-name="Preformatted_20_Text">${block.text.split('\n').map(text).join('<text:line-break/>')}</text:p>`;
        break;
      case 'rule':
        out += '<text:p text:style-name="Horizontal_20_Line"/>';
        break;
      case 'table': {
        const cols = Math.max(block.header.length, ...block.rows.map((r) => r.length), 1);
        const n = ++ctx.tables;
        const cellPara = (head: boolean, align: Align) => {
          const base = head ? 'Table_20_Heading' : 'Table_20_Contents';
          if (!align || align === 'left') return base;
          const key = `${base}|${align}`;
          if (!ctx.cellStyles.has(key)) ctx.cellStyles.set(key, `P_${head ? 'h' : 'c'}_${align}`);
          return ctx.cellStyles.get(key)!;
        };
        const row = (cells: Inline[][], head: boolean) =>
          '<table:table-row>' +
          Array.from({ length: cols }, (_, i) =>
            `<table:table-cell table:style-name="${head ? 'CellHead' : 'Cell'}" office:value-type="string">` +
            `<text:p text:style-name="${cellPara(head, block.align[i] ?? '')}">${inlines(cells[i] ?? [], ctx)}</text:p></table:table-cell>`,
          ).join('') +
          '</table:table-row>';
        out +=
          `<table:table table:name="Table${n}" table:style-name="Tbl"><table:table-column table:number-columns-repeated="${cols}"/>` +
          (block.header.length ? `<table:table-header-rows>${row(block.header, true)}</table:table-header-rows>` : '') +
          block.rows.map((r) => row(r, false)).join('') +
          '</table:table>';
        break;
      }
    }
  });
  return out;
}

function styles(language: string): string {
  const [lang, country] = language.split('-');
  const heading = (n: number) =>
    `<style:style style:name="Heading_20_${n}" style:display-name="Heading ${n}" style:family="paragraph" style:parent-style-name="Heading" ` +
    `style:next-style-name="Text_20_body" style:default-outline-level="${n}" style:class="text">` +
    `<style:text-properties fo:font-size="${[20, 16, 13, 12, 11, 11][n - 1]}pt" fo:font-weight="bold" style:font-weight-complex="bold"/></style:style>`;
  const listLevels = (ordered: boolean) =>
    Array.from({ length: 10 }, (_, i) => {
      const indent = `<style:list-level-properties text:list-level-position-and-space-mode="label-alignment"><style:list-level-label-alignment text:label-followed-by="listtab" text:list-tab-stop-position="${0.635 * (i + 1)}cm" fo:text-indent="-0.635cm" fo:margin-left="${0.635 * (i + 1)}cm"/></style:list-level-properties>`;
      return ordered
        ? `<text:list-level-style-number text:level="${i + 1}" style:num-suffix="." style:num-format="${['1', 'a', 'i'][i % 3]}">${indent}</text:list-level-style-number>`
        : `<text:list-level-style-bullet text:level="${i + 1}" text:bullet-char="${['•', '◦', '▪'][i % 3]}">${indent}</text:list-level-style-bullet>`;
    }).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles ${NS}>
<office:font-face-decls>
<style:font-face style:name="Calibri" svg:font-family="Calibri" style:font-family-generic="swiss"/>
<style:font-face style:name="Consolas" svg:font-family="Consolas" style:font-family-generic="modern" style:font-pitch="fixed"/>
</office:font-face-decls>
<office:styles>
<style:default-style style:family="paragraph"><style:paragraph-properties fo:hyphenation-ladder-count="no-limit"/><style:text-properties style:font-name="Calibri" fo:font-size="11pt" fo:language="${lang}" fo:country="${country ?? ''}"/></style:default-style>
<style:style style:name="Standard" style:family="paragraph" style:class="text"/>
<style:style style:name="Text_20_body" style:display-name="Text body" style:family="paragraph" style:parent-style-name="Standard" style:class="text"><style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0.25cm" fo:line-height="120%"/></style:style>
<style:style style:name="Heading" style:family="paragraph" style:parent-style-name="Standard" style:next-style-name="Text_20_body" style:class="text"><style:paragraph-properties fo:margin-top="0.45cm" fo:margin-bottom="0.2cm" fo:keep-with-next="always"/><style:text-properties fo:color="#1e1e1e"/></style:style>
${[1, 2, 3, 4, 5, 6].map(heading).join('\n')}
<style:style style:name="Quotations" style:family="paragraph" style:parent-style-name="Text_20_body" style:class="html"><style:paragraph-properties fo:margin-left="0.5cm" fo:margin-right="0.5cm" fo:padding-left="0.25cm" fo:border-left="1.5pt solid #3584e4" fo:border-right="none" fo:border-top="none" fo:border-bottom="none" fo:background-color="#f0f5fc"/></style:style>
<style:style style:name="List_20_Contents" style:display-name="List Contents" style:family="paragraph" style:parent-style-name="Text_20_body" style:class="list"><style:paragraph-properties fo:margin-bottom="0.1cm"/></style:style>
<style:style style:name="Preformatted_20_Text" style:display-name="Preformatted Text" style:family="paragraph" style:parent-style-name="Standard" style:class="html"><style:paragraph-properties fo:margin-top="0.1cm" fo:margin-bottom="0.35cm" fo:padding="0.15cm" fo:background-color="#f6f5f4"/><style:text-properties style:font-name="Consolas" fo:font-size="9.5pt"/></style:style>
<style:style style:name="Table_20_Contents" style:display-name="Table Contents" style:family="paragraph" style:parent-style-name="Standard" style:class="extra"><style:paragraph-properties fo:margin-top="0.05cm" fo:margin-bottom="0.05cm"/></style:style>
<style:style style:name="Table_20_Heading" style:display-name="Table Heading" style:family="paragraph" style:parent-style-name="Table_20_Contents" style:class="extra"><style:text-properties fo:font-weight="bold" style:font-weight-complex="bold"/></style:style>
<style:style style:name="Footnote" style:family="paragraph" style:parent-style-name="Standard" style:class="extra"><style:paragraph-properties fo:margin-left="0.4cm" fo:text-indent="-0.4cm"/><style:text-properties fo:font-size="9pt"/></style:style>
<style:style style:name="Diagram" style:family="paragraph" style:parent-style-name="Standard" style:class="text"><style:paragraph-properties fo:text-align="center" fo:margin-top="0.2cm" fo:margin-bottom="0.4cm" fo:keep-with-next="always"/></style:style>
<style:style style:name="Horizontal_20_Line" style:display-name="Horizontal Line" style:family="paragraph" style:parent-style-name="Standard" style:class="html"><style:paragraph-properties fo:margin-top="0.2cm" fo:margin-bottom="0.4cm" fo:border-bottom="0.5pt solid #deddda" fo:padding="0cm"/><style:text-properties fo:font-size="4pt"/></style:style>
<style:style style:name="Source_20_Text" style:display-name="Source Text" style:family="text"><style:text-properties style:font-name="Consolas" fo:font-size="10pt" fo:background-color="#f6f5f4"/></style:style>
<style:style style:name="Internet_20_link" style:display-name="Internet link" style:family="text"><style:text-properties fo:color="#1c71d8" style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"/></style:style>
<style:style style:name="Visited_20_Internet_20_Link" style:display-name="Visited Internet Link" style:family="text"><style:text-properties fo:color="#1c71d8" style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"/></style:style>
<text:outline-style style:name="Outline">${Array.from({ length: 10 }, (_, i) => `<text:outline-level-style text:level="${i + 1}" style:num-format=""/>`).join('')}</text:outline-style>
<text:list-style style:name="L_Bullet">${listLevels(false)}</text:list-style>
<text:list-style style:name="L_Number">${listLevels(true)}</text:list-style>
<text:notes-configuration text:note-class="footnote" style:num-format="1" text:start-value="0" text:footnotes-position="page" text:start-numbering-at="document"/>
</office:styles>
<office:automatic-styles>
<style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" style:print-orientation="portrait" fo:margin-top="2cm" fo:margin-bottom="2cm" fo:margin-left="2cm" fo:margin-right="2cm"/></style:page-layout>
</office:automatic-styles>
<office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"/></office:master-styles>
</office:document-styles>`;
}

export function buildOdt(doc: OfficeDoc, language: string): Uint8Array {
  const ctx: Ctx = { spanStyles: new Map(), cellStyles: new Map(), footnotes: doc.footnotes, usedNotes: new Set(), tables: 0, images: [] };
  const body = blocks(doc.blocks, ctx, { quote: false });

  const auto =
    [...ctx.spanStyles]
      .map(([key, name]) =>
        `<style:style style:name="${name}" style:family="text"${key.includes('c') ? ' style:parent-style-name="Source_20_Text"' : ''}><style:text-properties` +
        (key.includes('b') ? ' fo:font-weight="bold" style:font-weight-complex="bold"' : '') +
        (key.includes('i') ? ' fo:font-style="italic" style:font-style-complex="italic"' : '') +
        (key.includes('s') ? ' style:text-line-through-style="solid" style:text-line-through-type="single"' : '') +
        '/></style:style>',
      )
      .join('') +
    [...ctx.cellStyles]
      .map(([key, name]) => {
        const [parent, align] = key.split('|');
        return `<style:style style:name="${name}" style:family="paragraph" style:parent-style-name="${parent}"><style:paragraph-properties fo:text-align="${align === 'center' ? 'center' : 'end'}"/></style:style>`;
      })
      .join('') +
    '<style:style style:name="DiagramFrame" style:family="graphic"><style:graphic-properties style:vertical-pos="top" style:vertical-rel="baseline" fo:border="none" style:wrap="none"/></style:style>' +
    '<style:style style:name="T_sup" style:family="text"><style:text-properties style:text-position="super 58%"/></style:style>' +
    '<style:style style:name="Tbl" style:family="table"><style:table-properties style:width="17cm" table:align="margins" fo:margin-top="0.1cm" fo:margin-bottom="0.4cm"/></style:style>' +
    '<style:style style:name="Cell" style:family="table-cell"><style:table-cell-properties fo:padding="0.1cm" fo:border="0.5pt solid #deddda"/></style:style>' +
    '<style:style style:name="CellHead" style:family="table-cell"><style:table-cell-properties fo:padding="0.1cm" fo:border="0.5pt solid #deddda" fo:background-color="#f6f5f4"/></style:style>';

  const content =
    `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-content ${NS}>` +
    `<office:automatic-styles>${auto}</office:automatic-styles>` +
    `<office:body><office:text>${body}</office:text></office:body></office:document-content>`;

  const meta =
    `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-meta ${NS}><office:meta>` +
    `<meta:generator>Feder4Web</meta:generator><dc:title>${xml(doc.title)}</dc:title>` +
    `<meta:creation-date>${new Date().toISOString().replace(/\.\d+Z$/, '')}</meta:creation-date>` +
    '</office:meta></office:document-meta>';

  const manifest =
    '<?xml version="1.0" encoding="UTF-8"?>\n<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3">' +
    '<manifest:file-entry manifest:full-path="/" manifest:version="1.3" manifest:media-type="application/vnd.oasis.opendocument.text"/>' +
    '<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>' +
    '<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>' +
    '<manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>' +
    ctx.images.map((_, i) => `<manifest:file-entry manifest:full-path="Pictures/diagram-${i + 1}.png" manifest:media-type="image/png"/>`).join('') +
    '</manifest:manifest>';

  // "mimetype" must be the first entry and stored uncompressed.
  return zipSync({
    mimetype: [strToU8('application/vnd.oasis.opendocument.text'), { level: 0 }],
    'META-INF/manifest.xml': strToU8(manifest),
    'content.xml': strToU8(content),
    'styles.xml': strToU8(styles(language)),
    'meta.xml': strToU8(meta),
    ...Object.fromEntries(ctx.images.map((png, i) => [`Pictures/diagram-${i + 1}.png`, [png, { level: 0 }] as [Uint8Array, { level: 0 }]])),
  }, { level: 6 });
}

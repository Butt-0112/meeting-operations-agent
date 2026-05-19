import { unified } from "unified"
import remarkParse from "remark-parse"
import remarkStringify from "remark-stringify"
import strip from "strip-markdown"

export async function markdownToPlainText(markdown: string) {
  const file = await unified()
    .use(remarkParse)        // parser
    .use(strip)              // transformer
    .use(remarkStringify, {  // compiler (THIS WAS MISSING)
      bullet: "-",
      listItemIndent: "one"
    })
    .process(markdown)

  return String(file)
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import subsetFont from 'subset-font'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')

const SCAN_TARGETS = [
  'app.vue',
  'nuxt.config.ts',
  'pages',
  'components',
  'composables',
  'utils',
]

const ALLOWED_EXTS = new Set(['.vue', '.ts', '.tsx', '.js', '.jsx', '.json'])

const SOURCE_FONTS = [
  {
    weight: 500,
    input: path.join(rootDir, 'node_modules/@fontsource/lxgw-wenkai/files/lxgw-wenkai-latin-500-normal.woff2'),
    output: path.join(rootDir, 'assets/fonts/lxgw-wenkai-500.woff2'),
  },
  {
    weight: 700,
    input: path.join(rootDir, 'node_modules/@fontsource/lxgw-wenkai/files/lxgw-wenkai-latin-700-normal.woff2'),
    output: path.join(rootDir, 'assets/fonts/lxgw-wenkai-700.woff2'),
  },
]

function collectFiles(targetPath, out = []) {
  if (!fs.existsSync(targetPath)) return out
  const stat = fs.statSync(targetPath)
  if (stat.isFile()) {
    if (ALLOWED_EXTS.has(path.extname(targetPath))) out.push(targetPath)
    return out
  }
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
    collectFiles(path.join(targetPath, entry.name), out)
  }
  return out
}

function buildCharSet() {
  const chars = new Set()

  // 1. 保底常用 ASCII 可打印字符（数字、大小写字母、英文标点）
  for (let cp = 0x20; cp <= 0x7e; cp++) {
    chars.add(String.fromCodePoint(cp))
  }

  // 2. 保底常用中文标点与符号
  const basePunctuation = '，。、；：？！“”‘’（）【】《》—…·～￥©®™✦✧★☆●○◆◇▸▾◂▴→←↑↓×÷±°'
  for (const ch of basePunctuation) {
    chars.add(ch)
  }

  // 3. 扫描项目源码中出现的所有非 ASCII 字符（覆盖全部页面、组件、标题、备案号与彩蛋文案）
  const files = []
  for (const rel of SCAN_TARGETS) {
    collectFiles(path.join(rootDir, rel), files)
  }

  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf8')
    // 剔除 HTML / CSS / JS 注释中的中文，避免无用注释字混入字体子集
    const content = raw
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:\\])\/\/.*$/gm, '$1')
    for (const ch of content) {
      const cp = ch.codePointAt(0)
      if (cp !== undefined && cp > 0x7e) {
        chars.add(ch)
      }
    }
  }

  return Array.from(chars).join('')
}

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`
}

async function main() {
  const text = buildCharSet()
  const outDir = path.join(rootDir, 'assets/fonts')
  fs.mkdirSync(outDir, { recursive: true })

  console.log(`[subset-fonts] 扫描完成，共提取 ${text.length} 个唯一字符`)

  let totalBefore = 0
  let totalAfter = 0

  for (const font of SOURCE_FONTS) {
    if (!fs.existsSync(font.input)) {
      throw new Error(`未找到源字体文件: ${font.input}，请确认已安装 @fontsource/lxgw-wenkai`)
    }
    const sourceBuf = fs.readFileSync(font.input)
    const subsetBuf = await subsetFont(sourceBuf, text, { targetFormat: 'woff2' })
    fs.writeFileSync(font.output, subsetBuf)

    totalBefore += sourceBuf.length
    totalAfter += subsetBuf.length
    const ratio = ((1 - subsetBuf.length / sourceBuf.length) * 100).toFixed(2)
    console.log(
      `[subset-fonts] weight ${font.weight}: ${formatKB(sourceBuf.length)} -> ${formatKB(subsetBuf.length)} (减少 ${ratio}%)`,
    )
  }

  const totalRatio = ((1 - totalAfter / totalBefore) * 100).toFixed(2)
  console.log(
    `[subset-fonts] 总计: ${(totalBefore / 1024 / 1024).toFixed(2)} MB -> ${formatKB(totalAfter)} (减少 ${totalRatio}%)`,
  )
}

main().catch((err) => {
  console.error('[subset-fonts] 执行失败:', err)
  process.exit(1)
})

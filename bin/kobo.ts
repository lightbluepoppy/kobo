#!/usr/bin/env bun
/**
 * kobo — 作った道具を1つの端末から動かす。
 * 例: kobo help / kobo kurashi summary 11 / kobo wardrobe day / kobo seimei 佐藤 太郎
 */
import { runLine } from '../server/utils/tools'

const argv = process.argv.slice(2)
const line = argv.length ? argv.join(' ') : 'help'
const { ok, output } = runLine(line)
if (output) console.log(output)
if (!ok) process.exitCode = 1

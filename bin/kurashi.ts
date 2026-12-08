#!/usr/bin/env bun
/** kurashi — kobo の家計ツールを直接叩く短縮形。 */
import { runLine } from '../server/utils/tools'

const argv = process.argv.slice(2)
const { ok, output } = runLine(['kurashi', ...argv].join(' '))
if (output) console.log(output)
if (!ok) process.exitCode = 1

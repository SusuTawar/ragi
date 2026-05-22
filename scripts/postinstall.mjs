#!/usr/bin/env node
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const binDir = join(root, 'node_modules', '.bin');
const binScript = join(root, 'bin', 'ragi.js');

if (!existsSync(binScript)) process.exit(0);

const cmdPath = join(binDir, 'ragi.cmd');
const shPath = join(binDir, 'ragi');

if (existsSync(cmdPath)) process.exit(0);

if (!existsSync(binDir)) mkdirSync(binDir, { recursive: true });

const binAbs = binScript.replace(/\\/g, '/');

writeFileSync(cmdPath, [
  '@ECHO off',
  'GOTO start',
  ':find_dp0',
  'SET dp0=%~dp0',
  'EXIT /b',
  ':start',
  'SETLOCAL',
  'CALL :find_dp0',
  'IF EXIST "%dp0%\\node.exe" (',
  '  SET "_prog=%dp0%\\node.exe"',
  ') ELSE (',
  '  SET "_prog=node"',
  '  SET PATHEXT=%PATHEXT:;.JS;=;%',
  ')',
  `endLocal & "%_prog%" "${binAbs}" %*`,
  '',
].join('\r\n'));

writeFileSync(shPath, [
  '#!/bin/sh',
  `exec node "${binAbs}" "$@"`,
  '',
].join('\n'), { mode: 0o755 });

console.log('created dev shim: ragi.cmd');

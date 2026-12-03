import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const ownerId = '47938025-af35-4c90-a9bf-6ada88e37eec'
export const ownerEmail = 'propietario.auditoria@example.invalid'

const directory = fileURLToPath(new URL('../../test-results/audit-demo/', import.meta.url))
const credential = fileURLToPath(new URL('../../test-results/audit-demo/owner.dpapi', import.meta.url))

function powershell(code, input) {
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', code], {
    input, encoding: 'utf8', windowsHide: true, timeout: 10000,
  })
  if (result.status !== 0) throw new Error('No se pudo acceder a la credencial de demostración para el usuario de Windows actual.')
  return result.stdout.trim()
}

const dpapi = "Add-Type -AssemblyName System.Security; $inputText = [Console]::In.ReadToEnd(); $scope = [Security.Cryptography.DataProtectionScope]::CurrentUser"

export function demoOwnerPassword(create = false) {
  if (!existsSync(credential)) {
    if (!create) throw new Error('Primero inicia la demostración para crear la cuenta local.')
    const password = `${randomBytes(24).toString('base64url')}!A1`
    const ciphertext = powershell(`${dpapi}; [Convert]::ToBase64String([Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($inputText), $null, $scope))`, password)
    mkdirSync(directory, { recursive: true })
    writeFileSync(credential, ciphertext, { flag: 'wx', mode: 0o600 })
    return password
  }
  return powershell(`${dpapi}; [Text.Encoding]::UTF8.GetString([Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String($inputText), $null, $scope))`, readFileSync(credential, 'utf8'))
}

if (process.argv.includes('--copy-password')) {
  powershell('Set-Clipboard -Value ([Console]::In.ReadToEnd()) -ErrorAction Stop', demoOwnerPassword())
  console.log('La contraseña local de demostración se copió al portapapeles de Windows.')
}

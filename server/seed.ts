import { resetData } from './storage.ts'

try {
  await resetData()
  console.log('Учебные данные восстановлены.')
} catch (error) {
  console.error(error)
  process.exitCode = 1
}
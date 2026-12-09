import { seed } from './seed'
import { config } from '../config'
import { createDatabase } from '../db/database'

const database = createDatabase(`${config.dataDir}/flowcv.sqlite`)
const accounts = seed(database)
database.$client.close()

console.log(`Données fictives prêtes dans ${config.dataDir}`)
for (const account of accounts) {
  console.log(`  ${account.email} · mot de passe ${account.password} · ${account.cvs} CV`)
}

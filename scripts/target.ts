import { deployment } from '../src/config/deployment'

const target = deployment(process.env.DEPLOY_TARGET, process.env.SITE_URL)
if (!target.deployed) throw new Error('Choose a deployment target.')
console.log(target.worker)

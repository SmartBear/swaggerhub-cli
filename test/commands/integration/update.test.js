import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const apiIdentifier = 'org/api/1.0.0'
const integrationId = 'integration_id'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('valid integration:update', () => {
  it('runs integration:update with json config file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .put(`/${apiIdentifier}/integrations/${integrationId}`)
      .matchHeader('Content-Type', 'application/json')
      .reply(200)

    const { stdout, error } = await runCommand(['integration:update', `${apiIdentifier}/${integrationId}`, '--file=test/resources/github.json'])
    expect(error).to.be.undefined
    expect(stdout).to.equal(`Updated integration \'${integrationId}\' on API \'${apiIdentifier}\'\n`)
  })
})

describe('invalid integration:update command issues', () => {
  it('runs integration:update with no identifier provided', async () => {
    const { error } = await runCommand(['integration:update'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs integration:update with no required --file flag', async () => {
    const { error } = await runCommand(['integration:update', 'owner/api/version/integration'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs integration:update without integration identifier provided', async () => {
    const { error } = await runCommand(['integration:update', 'owner/api/version', '-f=test/resources/github.json'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs integration:update with to many identifiers provided', async () => {
    const { error } = await runCommand([
      'integration:update', 'owner/api/verion/integration/integrationId', '-f=test/resources/github.json'
    ])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('invalid integration:update', () => {
  it('runs integration:update with an API / integration that doesn\'t exist', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .put(`/${apiIdentifier}/integrations/${integrationId}`)
      .reply(404, { message: `Integration type GITHUB with ID '${integrationId}' not found` })

    const { error } = await runCommand(['integration:update', `${apiIdentifier}/${integrationId}`, '--file=test/resources/github.json'])
    expect(error).to.exist
    expect(error.message).to.equal(`Integration type GITHUB with ID '${integrationId}' not found`)
  })
})

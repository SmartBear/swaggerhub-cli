import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const validApi = 'org/api/1.0.0'
const validPath = 'org/api/1.0.0/integrations/integration-id'
const shubUrl = 'https://test-api.swaggerhub.com'
const integrationResponse = {
    id: 'integration-id',
    name: 'Api Auto Mocking Integration',
    configType: 'API_AUTO_MOCKING',
    enabled: true,
    defaultResponseType: 'application/json',
    modify: true
  }

describe('valid integration:delete', () => {
  it('runs integration:delete with valid integration', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .delete(`/${validPath}`)
      .reply(200, 'ok')

    const { stdout, error } = await runCommand(['integration:delete', `${validApi}/integration-id`])
    expect(error).to.be.undefined
    expect(stdout).to.contain("Deleted integration 'integration-id' from API 'org/api/1.0.0'")
  })
})

describe('invalid integration:delete command issues', () => {
  it('runs integration:delete with no identifier provided', async () => {
    const { error } = await runCommand(['integration:delete'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs integration:delete without integration identifier provided', async () => {
    const { error } = await runCommand(['integration:delete', 'owner/api/version'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('invalid integration:delete', () => {
  it('runs integration:delete with an integration that doesn\'t exist', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .delete(`/${validPath}`)
      .reply(404, { message: 'The specified API or integration ID was not found' })

    const { error } = await runCommand(['integration:delete', `${validApi}/integration-id`])
    expect(error).to.exist
    expect(error.message).to.equal('The specified API or integration ID was not found')
  })

  it('runs integration:delete with an API that doesn\'t exist', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .delete(`/${validPath}`)
      .reply(404, { message: 'Unknown API org/api:1.0.0' })

    const { error } = await runCommand(['integration:delete', `${validApi}/integration-id`])
    expect(error).to.exist
    expect(error.message).to.equal('Unknown API org/api:1.0.0')
  })
})

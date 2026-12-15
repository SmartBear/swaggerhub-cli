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

describe('valid integration:get', () => {
  it('runs integration:get with valid integration', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`, { reqheaders: { Accept: 'application/json' } })
      .get(`/${validPath}`)
      .reply(200, integrationResponse)

    const { stdout, error } = await runCommand(['integration:get', `${validApi}/integration-id`])
    expect(error).to.be.undefined
    expect(stdout).to.contain(JSON.stringify(integrationResponse, null, 2))
  })
})

describe('invalid integration:get command issues', () => {
  it('runs integration:get with no identifier provided', async () => {
    const { error } = await runCommand(['integration:get'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs integration:get with api version identifier provided', async () => {
    const { error } = await runCommand(['integration:get', 'owner/api/version'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('invalid integration:get', () => {
  it('runs integration:get with an integration that doesn\'t exist', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get(`/${validPath}`)
      .reply(404, { message: 'The specified API or integration ID was not found' })

    const { error } = await runCommand(['integration:get', `${validApi}/integration-id`])
    expect(error).to.exist
    expect(error.message).to.equal('The specified API or integration ID was not found')
  })

  it('runs integration:get with an API that doesn\'t exist', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get(`/${validPath}`)
      .reply(404, { message: 'Unknown API org/api:1.0.0' })

    const { error } = await runCommand(['integration:get', `${validApi}/integration-id`])
    expect(error).to.exist
    expect(error.message).to.equal('Unknown API org/api:1.0.0')
  })
})

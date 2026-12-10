import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const validApi = 'org/api/1.0.0'
const shubUrl = 'https://test.api.swaggerhub.com'
const integrationResponse = {
  'integrations': [
      {
          'id': '12345678-c3d1-41f0-9425-ebdb52c8113c',
          'name': 'GitHub Sync',
          'enabled': true,
          'configType': 'GITHUB'
      },
      {
          'id': 'abcdef00-6925-47b9-be97-1d2ba3ddc69a',
          'name': 'API Automock',
          'enabled': false,
          'configType': 'API_AUTO_MOCKING'
      }
  ]
}

describe('valid integration:list', () => {
  it('runs integration:list with valid API', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`, { reqheaders: { Accept: 'application/json' } })
      .get(`/${validApi}/integrations`)
      .reply(200, integrationResponse)

    const { stdout, error } = await runCommand(['integration:list', validApi])
    expect(error).to.be.undefined
    expect(stdout).to.contain('12345678-c3d1-41f0-9425-ebdb52c8113c   GitHub Sync    GITHUB             true')
    expect(stdout).to.contain('abcdef00-6925-47b9-be97-1d2ba3ddc69a   API Automock   API_AUTO_MOCKING   false')
  })

    it('runs integration:list with default API version', async () => {
      stubConfig(shubUrl)
      nock(`${shubUrl}/apis`)
        .get('/org/api/settings/default')
        .reply(200, { version: '1.0.0' })
      nock(`${shubUrl}/apis`, { reqheaders: { Accept: 'application/json' } })
        .get(`/${validApi}/integrations`)
        .reply(200, integrationResponse)

      const { stdout, error } = await runCommand(['integration:list', 'org/api'])
      expect(error).to.be.undefined
      expect(stdout).to.contain('12345678-c3d1-41f0-9425-ebdb52c8113c   GitHub Sync    GITHUB             true')
      expect(stdout).to.contain('abcdef00-6925-47b9-be97-1d2ba3ddc69a   API Automock   API_AUTO_MOCKING   false')
    })
})

describe('invalid integration:list command issues', () => {
  it('runs integration:list with no identifier provided', async () => {
    const { error } = await runCommand(['integration:list'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs integration:list with integration identifier provided', async () => {
    const { error } = await runCommand(['integration:list', 'owner/api/version/integrationId'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('invalid integration:list', () => {
  it('runs integration:list with an API version that doesn\'t exist', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get(`/${validApi}/integrations`)
      .reply(404, { message: 'Unknown API org/api:1.0.0' })

    const { error } = await runCommand(['integration:list', validApi])
    expect(error).to.exist
    expect(error.message).to.equal('Unknown API org/api:1.0.0')
  })

  it('runs integration:list with an API that doesn\'t exist', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api/settings/default')
      .reply(404, { message: 'Unknown API org/api' })

    const { error } = await runCommand(['integration:list', 'org/api'])
    expect(error).to.exist
    expect(error.message).to.equal('Unknown API org/api')
  })
})


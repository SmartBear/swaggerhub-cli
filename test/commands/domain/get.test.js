import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import * as yaml from 'js-yaml'
import { stubConfig } from '../../helpers/index.js'

const validIdentifier = 'org1/domain2/1.0.0'
const jsonResponse = {
  openapi: '3.0.0',
  info: {
    title: 'Petstore Domain',
    description: 'Components for Petstore.',
    version: '1.0.0'
  }
}

describe('invalid identifier on domain:get', () => {
  it('runs domain:get with no identifier provided', async () => {
    const { error } = await runCommand(['domain:get'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:get with invalid identifier provided', async () => {
    const { error } = await runCommand(['domain:get', 'invalid'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('valid identifier on domain:get', () => {
  it('runs domain:get --json and returns response in json format', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/domains', { reqheaders: { Accept: 'application/json' } })
      .get(`/${validIdentifier}`)
      .reply(200, jsonResponse)

    const { stdout, error } = await runCommand(['domain:get', 'org1/domain2/1.0.0', '--json'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(JSON.stringify(jsonResponse, null, 2))
  })

  it('runs domain:get -j and returns response in json format', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/domains', { reqheaders: { Accept: 'application/json' } })
      .get(`/${validIdentifier}`)
      .reply(200, jsonResponse)

    const { stdout, error } = await runCommand(['domain:get', 'org1/domain2/1.0.0', '-j'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(JSON.stringify(jsonResponse, null, 2))
  })

  it('runs domain:get and returns response in yaml format', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/domains', { reqheaders: { Accept: 'application/yaml' } })
      .get(`/${validIdentifier}`)
      .reply(200, yaml.dump(jsonResponse))

    const { stdout, error } = await runCommand(['domain:get', 'org1/domain2/1.0.0'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(yaml.dump(jsonResponse))
  })

  it('runs domain:get to return default domain version in yaml format', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/domains')
      .get('/org1/domain2/settings/default')
      .reply(200, { version: '1.0.0' })
    nock('https://api.swaggerhub.com/domains', { reqheaders: { Accept: 'application/yaml' } })
      .get(`/${validIdentifier}`)
      .reply(200, yaml.dump(jsonResponse))

    const { stdout, error } = await runCommand(['domain:get', 'org1/domain2'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(yaml.dump(jsonResponse))
  })

  it('runs domain:get to return default domain version in json format', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/domains')
      .get('/org1/domain2/settings/default')
      .reply(200, { version: '1.0.0' })
    nock('https://api.swaggerhub.com/domains', { reqheaders: { Accept: 'application/json' } })
      .get(`/${validIdentifier}`)
      .reply(200, jsonResponse)

    const { stdout, error } = await runCommand(['domain:get', 'org1/domain2', '-j'])
    expect(error).to.be.undefined
    expect(stdout).to.contain(JSON.stringify(jsonResponse, null, 2))
  })
})

describe('swaggerhub errors on domain:get', () => {
  it('internal server error returned by Swagger, command fails', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/domains')
      .get(`/${validIdentifier}`)
      .reply(500, { message: 'Internal Server Error' })

    const { error } = await runCommand(['domain:get', 'org1/domain2/1.0.0'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('not found returned by Swagger, command fails', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/domains')
      .get(`/${validIdentifier}`)
      .reply(404, { message: 'Not found' })

    const { error } = await runCommand(['domain:get', 'org1/domain2/1.0.0'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('blocked private domain returned by Swagger, command fails', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/domains')
      .get(`/${validIdentifier}`)
      .reply(403, { message: 'Error: This private API is blocked because you have exceeded your current ' +
        'plan\'s limits' })

    const { error } = await runCommand(['domain:get', 'org1/domain2/1.0.0'])
    expect(error).to.exist
    expect(error?.message).to.equal('Error: This private API is blocked because you have exceeded your current ' +
      'plan\'s limits')
  })

  it('no content returned from swaggerhub', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/domains')
      .get(`/${validIdentifier}`)
      .reply(200)

    const { error } = await runCommand(['domain:get', 'org1/domain2/1.0.0'])
    expect(error).to.exist
    expect(error?.message).to.equal('No content field provided')
  })

  it('not found returned when fetching default version of domain', async () => {
    stubConfig()
    nock('https://api.swaggerhub.com/domains')
      .get('/org1/domain2/settings/default')
      .reply(404, { message: 'Unknown domain org1/domain2' })

    const { error } = await runCommand(['domain:get', 'org1/domain2'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

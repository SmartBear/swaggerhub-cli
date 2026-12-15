import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import config from '../../../src/config/index.js'
import { stubConfig } from '../../helpers/index.js'
const validIdentifier = 'org/domain/1.0.0'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('invalid domain:create command issues', () => {
  it('runs domain:create with no identifier provided', async () => {
    const { error } = await runCommand(['domain:create'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:create with no required --file flag', async () => {
    const { error } = await runCommand(['domain:create', 'invalid'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:create with org identifier provided', async () => {
    const { error } = await runCommand(['domain:create', 'owner', '-f=test/resources/valid_domain.yaml'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('invalid domain:create file issues', () => {
  it('runs domain:create with file not found', async () => {
    const { error } = await runCommand(['domain:create', `${validIdentifier}`, '-f=test/resources/missing_file.yaml'])
    expect(error).to.exist
    expect(error?.message).to.contain('File \'test/resources/missing_file.yaml\' not found')
  })

  it('runs domain:create with incorrectly formatted file', async () => {
    const { error } = await runCommand([
      'domain:create',
      `${validIdentifier}`,
      '--file=test/resources/invalid_format.yaml'
    ])
    expect(error).to.exist
    expect(error?.message).to.contain('There was a problem parsing test/resources/invalid_format.yaml.')
  })

    it('runs domain:create with file missing version', async () => {
      const { error } = await runCommand(['domain:create', 'org/domain', '--file=test/resources/missing_version.yaml'])
      expect(error).to.exist
      expect(error?.message).to.contain('Cannot determine version from file')
    })
})

describe('invalid domain:create', () => {
  it('runs domain:create with domain version already exists', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.0.0')
      .reply(200)

    const { error } = await runCommand(['domain:create', `${validIdentifier}`, '-f=test/resources/valid_domain.yaml'])
    expect(error).to.exist
    expect(error?.message).to.contain(`Domain version '${validIdentifier}' already exists in Swagger`)
  })

  it('runs domain:create with error retrieving domains', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(500, '{ "code": 500, "message": "Error"}')

    const { error } = await runCommand(['domain:create', `${validIdentifier}`, '-f=test/resources/valid_domain.yaml'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:create with error on retrieving domain version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.0.0')
      .reply(500, '{ "code": 500, "message": "Error"}')

    const { error } = await runCommand([
      'domain:create',
      `${validIdentifier}`,
      '--file=test/resources/valid_domain.json'
    ])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs domain:create with org that doesn\'t exist', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/orgNotExist/domain')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/orgNotExist/domain?version=1.0.0&isPrivate=true')
      .reply(404, '{"code":404,"message":"{\\\"code\\\":404,\\\"message\\\":\\\"Object doesn\'t exist\\\"}"}')

    const { error } = await runCommand([
      'domain:create',
      'orgNotExist/domain/1.0.0',
      '--file=test/resources/valid_domain.json'
    ])
    expect(error).to.exist
    expect(error?.message).to.equal('Object doesn\'t exist')
  })

  it('runs domain:create when the domain limit has been reached', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/overLimit')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/org/overLimit?version=1.0.0&isPrivate=true')
      .reply(403, '{"code":403,"message":"You have reached the limit of domains"}')

    const { error } = await runCommand([
      'domain:create',
      'org/overLimit/1.0.0',
      '--file=test/resources/valid_domain.json'
    ])
    expect(error).to.exist
    expect(error?.message).to.equal('You have reached the limit of domains')
  })
  
  it('error shows as create failed and publish and setdefault are not executed', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/orgNotExist/domain')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/orgNotExist/domain?version=1.0.0&isPrivate=true')
      .reply(404, '{"code":404,"message":"{\\\"code\\\":404,\\\"message\\\":\\\"Object doesn\'t exist\\\"}"}')

    const { error } = await runCommand([
      'domain:create', 'orgNotExist/domain/1.0.0', '-f=test/resources/valid_domain.yaml',
      '--published=publish', '--setdefault'
    ])
    expect(error).to.exist
    expect(error?.message).to.contain('Object doesn\'t exist')
  })

  it('error shows as publish failed and setdefault is not executed', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.0.0&isPrivate=true')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.0.0/settings/lifecycle')
      .reply(500, '{ "code": 500, "message": "An error occurred. Publishing domain failed"}')

    const { error } = await runCommand([
      'domain:create',
      `${validIdentifier}`,
      '-f=test/resources/valid_domain.yaml',
      '--setdefault',
      '--published=publish'
    ])
    expect(error).to.exist
    expect(error?.message).to.contain('An error occurred. Publishing domain failed')
  })

  it('error shows as setdefault failed', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.0.0&isPrivate=true')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.0.0/settings/lifecycle', { published: true })
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/settings/default', { version: '1.0.0' })
      .reply(500, '{ "code": 500, "message": "An error occurred. Setting default version failed"}')

    const { error } = await runCommand([
      'domain:create',
      `${validIdentifier}`,
      '-f=test/resources/valid_domain.yaml',
      '--published=publish',
      '--setdefault'
    ])
    expect(error).to.exist
    expect(error?.message).to.contain('An error occurred. Setting default version failed')
  })
})

describe('valid domain:create', () => {
  it('runs domain:create with yaml file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.0.0&isPrivate=true')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)

    const { stdout, error } = await runCommand([
      'domain:create',
      `${validIdentifier}`,
      '--file=test/resources/valid_domain.yaml'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created domain \'org/domain\'')
  })

  it('runs domain:create to set default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.0.0&isPrivate=true')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/settings/default', { version: '1.0.0' })
      .reply(200)

    const { stdout, error } = await runCommand([
      'domain:create',
      `${validIdentifier}`,
      '--file=test/resources/valid_domain.yaml',
      '--setdefault'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created domain \'org/domain\'\nDefault version of org/domain set to 1.0.0')
  })

  it('runs domain:create to publish domain', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.0.0&isPrivate=true')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.0.0/settings/lifecycle', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand([
      'domain:create',
      `${validIdentifier}`,
      '--file=test/resources/valid_domain.yaml',
      '--published=publish'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created domain \'org/domain\'\nPublished domain org/domain/1.0.0')
  })

  it('runs domain:create with published=unpublish', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.0.0&isPrivate=true')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)

    const { stdout, error } = await runCommand([
      'domain:create',
      `${validIdentifier}`,
      '--file=test/resources/valid_domain.yaml',
      '--published=unpublish'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created domain \'org/domain\'')
  })

  it('runs domain:create to publish domain and set default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.0.0&isPrivate=true')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/1.0.0/settings/lifecycle', { published: true })
      .reply(200)
    nock(`${shubUrl}/domains`)
      .put('/org/domain/settings/default', { version: '1.0.0' })
      .reply(200)

    const { stdout, error } = await runCommand([
      'domain:create',
      `${validIdentifier}`,
      '--file=test/resources/valid_domain.yaml',
      '--setdefault',
      '--published=publish'
    ])
    expect(error).to.be.undefined
    expect(stdout).to
      .contains('Created domain \'org/domain\'\n' +
        'Published domain org/domain/1.0.0\n' +
        'Default version of org/domain set to 1.0.0')
  })

  it('runs domain:create with json file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=2.0.0&isPrivate=false')
      .matchHeader('Content-Type', 'application/json')
      .reply(201)

    const { stdout, error } = await runCommand([
        'domain:create', 
        'org/domain/2.0.0', 
        '--file=test/resources/valid_domain.json', 
        '--visibility=public'
      ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created domain \'org/domain\'')
  })
})

describe('valid create new version with domain:create', () => {
  it('runs domain:create with yaml file reading version from file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.2.3')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.2.3&isPrivate=true')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)

    const { stdout, error } = await runCommand([
      'domain:create',
      'org/domain',
      '--file=test/resources/valid_domain.yaml'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created version 1.2.3 of domain \'org/domain\'')
  })

  it('runs domain:create with json file reading version from file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/domains`)
      .get('/org/domain')
      .reply(200)
    nock(`${shubUrl}/domains`)
      .get('/org/domain/1.2.3')
      .reply(404)
    nock(`${shubUrl}/domains`)
      .post('/org/domain?version=1.2.3&isPrivate=false')
      .reply(201)

    const { stdout, error } = await runCommand([
        'domain:create', 
        'org/domain', 
        '--file=test/resources/valid_domain.json', 
        '--visibility=public'
      ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created version 1.2.3 of domain \'org/domain\'')
  })
})

describe('valid create new version with domain:create using invalid swaggerhub url', () => {
  it('runs domain:create against invalid swaggerhub url', async () => {
    stubConfig(`${shubUrl}/v1`)

    const { error } = await runCommand(['domain:create', 'org/domain', '--file=test/resources/valid_domain.yaml'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

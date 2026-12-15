import { expect } from 'chai'
import { runCommand } from '@oclif/test'
import nock from 'nock'
import { stubConfig } from '../../helpers/index.js'
const validIdentifier = 'org/api/1.0.0'
const shubUrl = 'https://test-api.swaggerhub.com'

describe('invalid api:create command issues', () => {
  it('runs api:create with no identifier provided', async () => {
    const { error } = await runCommand(['api:create'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:create with no required --file flag', async () => {
    const { error } = await runCommand(['api:create', 'invalid'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:create with org identifier provided', async () => {
    const { error } = await runCommand(['api:create', 'owner', '-f=test/resources/valid_api.yaml'])
    expect(error?.oclif?.exit).to.equal(2)
  })
})

describe('invalid api:create file issues', () => {
  it('runs api:create with file not found', async () => {
    const { error } = await runCommand(['api:create', validIdentifier, '-f=test/resources/missing_file.yaml'])
    expect(error.message).to.contain('File \'test/resources/missing_file.yaml\' not found')
  })

  it('runs api:create with incorrectly formatted file', async () => {
    const { error } = await runCommand(['api:create', validIdentifier, '--file=test/resources/invalid_format.yaml'])
    expect(error.message).to.contain('There was a problem parsing test/resources/invalid_format.yaml.')
  })

  it('runs api:create with file missing specification', async () => {
    const { error } = await runCommand([
      'api:create',
      validIdentifier,
      '--file=test/resources/missing_oas_version.yaml'
    ])
    expect(error.message).to.contain('Cannot determine specification from file')
  })

    it('runs api:create with file missing version', async () => {
      const { error } = await runCommand(['api:create', 'org/api', '--file=test/resources/missing_version.yaml'])
      expect(error.message).to.contain('Cannot determine version from file')
    })
})

describe('invalid api:create', () => {
  it('runs api:create with API version already exists', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .get('/org/api/1.0.0')
      .reply(200)

    const { error } = await runCommand(['api:create', validIdentifier, '-f=test/resources/valid_api.yaml'])
    expect(error.message).to.contain(`API version '${validIdentifier}' already exists in Swagger`)
  })

  it('runs api:create with error retrieving APIs', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(500, '{ "code": 500, "message": "Error"}')

    const { error } = await runCommand(['api:create', validIdentifier, '-f=test/resources/valid_api.yaml'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:create with error on retrieving API version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .get('/org/api/1.0.0')
      .reply(500, '{ "code": 500, "message": "Error"}')

    const { error } = await runCommand(['api:create', validIdentifier, '--file=test/resources/valid_api.json'])
    expect(error?.oclif?.exit).to.equal(2)
  })

  it('runs api:create with org that doesn\'t exist', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/orgNotExist/api')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/orgNotExist/api?version=1.0.0&isPrivate=true&specification=openapi-3.0.0')
      .reply(404, '{"code":404,"message":"{\\\"code\\\":404,\\\"message\\\":\\\"Object doesn\'t exist\\\"}"}')

    const { error } = await runCommand(['api:create', 'orgNotExist/api/1.0.0', '--file=test/resources/valid_api.json'])
    expect(error.message).to.equal('Object doesn\'t exist')
  })

  it('runs api:create when the API limit has been reached', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/overLimitApi')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/overLimitApi?version=1.0.0&isPrivate=true&specification=openapi-3.0.0')
      .reply(403, '{"code":403,"message":"You have reached the limit of APIs"}')

    const { error } = await runCommand(['api:create', 'org/overLimitApi/1.0.0', '--file=test/resources/valid_api.json'])
    expect(error.message).to.equal('You have reached the limit of APIs')
  })
  
  it('error shows as create failed and publish and setdefault are not executed', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/orgNotExist/api')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/orgNotExist/api?version=1.0.0&isPrivate=true&specification=openapi-2.0')
      .reply(404, '{"code":404,"message":"{\\\"code\\\":404,\\\"message\\\":\\\"Object doesn\'t exist\\\"}"}')

    const { error } = await runCommand([
      'api:create', 
      'orgNotExist/api/1.0.0', 
      '-f=test/resources/valid_api.yaml', 
      '--published=publish', 
      '--setdefault'
    ])
    expect(error.message).to.contain('Object doesn\'t exist')
  })
  
  it('error shows as publish failed and setdefault is not executed', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=1.0.0&isPrivate=true&specification=openapi-2.0')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)
    nock(`${shubUrl}/apis`)
      .put('/org/api/1.0.0/settings/lifecycle')
      .reply(500, '{ "code": 500, "message": "An error occurred. Publishing API failed"}')

    const { error } = await runCommand([
      'api:create',
      validIdentifier,
      '-f=test/resources/valid_api.yaml',
      '--setdefault',
      '--published=publish'
    ])
    expect(error.message).to.contain('An error occurred. Publishing API failed')
  })

  it('error shows as setdefault failed', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=1.0.0&isPrivate=true&specification=openapi-2.0')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)
    nock(`${shubUrl}/apis`)
      .put('/org/api/1.0.0/settings/lifecycle', { published: true })
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '1.0.0' })
      .reply(500, '{ "code": 500, "message": "An error occurred. Setting default version failed"}')

    const { error } = await runCommand([
      'api:create',
      validIdentifier,
      '-f=test/resources/valid_api.yaml',
      '--published=publish',
      '--setdefault'
    ])
    expect(error.message).to.contain('An error occurred. Setting default version failed')
  })
})

describe('valid api:create', () => {
  it('runs api:create with yaml file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=1.0.0&isPrivate=true&specification=openapi-2.0')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)

    const { stdout, error } = await runCommand(['api:create', validIdentifier, '--file=test/resources/valid_api.yaml'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created API \'org/api\'')
  })

  it('runs api:create to set default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=1.0.0&isPrivate=true&specification=openapi-2.0')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '1.0.0' })
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:create',
      validIdentifier,
      '--file=test/resources/valid_api.yaml',
      '--setdefault'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created API \'org/api\'\nDefault version of org/api set to 1.0.0')
  })

  it('runs api:create to publish API', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=1.0.0&isPrivate=true&specification=openapi-2.0')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)
    nock(`${shubUrl}/apis`)
      .put('/org/api/1.0.0/settings/lifecycle', { published: true })
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:create',
      validIdentifier,
      '--file=test/resources/valid_api.yaml',
      '--published=publish'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created API \'org/api\'\nPublished API org/api/1.0.0')
  })

  it('runs api:create to publish API and set default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=1.0.0&isPrivate=true&specification=openapi-2.0')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)
    nock(`${shubUrl}/apis`)
      .put('/org/api/1.0.0/settings/lifecycle', { published: true })
      .reply(200)
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '1.0.0' })
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:create', 
      validIdentifier, 
      '--file=test/resources/valid_api.yaml', 
      '--setdefault', 
      '--published=publish'
    ])
    expect(error).to.be.undefined
    expect(stdout).to
      .contains('Created API \'org/api\'\nPublished API org/api/1.0.0\nDefault version of org/api set to 1.0.0')
  })

  it('run api:create with published=unpublish and set default version', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=1.0.0&isPrivate=true&specification=openapi-2.0')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)
    nock(`${shubUrl}/apis`)
      .put('/org/api/settings/default', { version: '1.0.0' })
      .reply(200)

    const { stdout, error } = await runCommand([
      'api:create', 
      validIdentifier, 
      '--file=test/resources/valid_api.yaml', 
      '--setdefault', 
      '--published=unpublish'
    ])
    expect(error).to.be.undefined
    expect(stdout).to
      .contains('Created API \'org/api\'\nDefault version of org/api set to 1.0.0')
  })

  it('runs api:create with json file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=2.0.0&isPrivate=false&specification=openapi-3.0.0')
      .matchHeader('Content-Type', 'application/json')
      .reply(201)

    const { stdout, error } = await runCommand([
      'api:create', 
      'org/api/2.0.0', 
      '--file=test/resources/valid_api.json', 
      '--visibility=public'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created API \'org/api\'')
  })

  it('runs api:create with asyncapi json file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=2.0.0&isPrivate=false&specification=asyncapi-2.x.x')
      .matchHeader('Content-Type', 'application/json')
      .reply(201)

    const { stdout, error } = await runCommand([
        'api:create',
        'org/api/2.0.0',
        '--file=test/resources/valid_asyncapi.json',
        '--visibility=public'
      ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created API \'org/api\'')
  })
  it('runs api:create with asyncapi yaml file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=2.0.0&isPrivate=false&specification=asyncapi-2.x.x')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)

    const { stdout, error } = await runCommand([
        'api:create',
        'org/api/2.0.0',
        '--file=test/resources/valid_asyncapi.yaml',
        '--visibility=public'
      ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created API \'org/api\'')
  })
})

describe('valid create new version with api:create', () => {
  it('runs api:create with yaml file reading version from file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .get('/org/api/1.0.1')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=1.0.1&isPrivate=true&specification=openapi-2.0')
      .matchHeader('Content-Type', 'application/yaml')
      .reply(201)

    const { stdout, error } = await runCommand(['api:create', 'org/api', '--file=test/resources/valid_api.yaml'])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created version 1.0.1 of API \'org/api\'')
  })

  it('runs api:create with json file reading version from file', async () => {
    stubConfig(shubUrl)
    nock(`${shubUrl}/apis`)
      .get('/org/api')
      .reply(200)
    nock(`${shubUrl}/apis`)
      .get('/org/api/2.0.0')
      .reply(404)
    nock(`${shubUrl}/apis`)
      .post('/org/api?version=2.0.0&isPrivate=false&specification=openapi-3.0.0')
      .reply(201)

    const { stdout, error } = await runCommand([
      'api:create', 
      'org/api', 
      '--file=test/resources/valid_api.json', 
      '--visibility=public'
    ])
    expect(error).to.be.undefined
    expect(stdout).to.contain('Created version 2.0.0 of API \'org/api\'')
  })
})

describe('valid create new version with api:create using invalid swaggerhub url', () => {
  it('runs api:create with invalid swaggerhub url', async () => {
    stubConfig(`${shubUrl}/v1`)

    const { error } = await runCommand(['api:create', 'org/api', '--file=test/resources/valid_api.yaml'])
    expect(error?.oclif?.exit).to.equal(2)
  })

})

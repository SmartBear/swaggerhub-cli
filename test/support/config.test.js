import { expect } from 'chai'
import sinon from 'sinon'
import fs from 'node:fs'
import * as mock from '../resources/config.js'
import { isEqual } from '../../src/utils/general.js'
import { fileIO, setConfig, getConfig, isURLValid } from '../../src/config/index.js'

const readJSONSync = path => JSON.parse(fs.readFileSync(path, 'utf8'))
const writeJSONSync = (path, data) => fs.writeFileSync(path, JSON.stringify(data))
const removeSync = path => fs.rmSync(path, { force: true })

const envShubUrl = 'https://environmental.var'
const envApiKey = 'api-key-from-env-variable'

const createEmptyConfigFile = () => writeJSONSync(mock.configFilePath, {})
const createConfigFile = () => writeJSONSync(mock.configFilePath, mock.config)
const createConfigFileWithConfig = config => writeJSONSync(mock.configFilePath, config)

// Sets environment variables for the current test; restored in afterEach.
let savedEnv
const setEnv = vars => {
  savedEnv = { ...Object.fromEntries(Object.keys(vars).map(k => [k, process.env[k]])), ...savedEnv }
  Object.assign(process.env, vars)
}
const restoreEnv = () => {
  for (const [k, v] of Object.entries(savedEnv ?? {})) {
    if (v === undefined) delete process.env[k]
    else process.env[k] = v
  }
  savedEnv = undefined
}

describe('config ', () => {
  before(() => global.configFilePath = mock.configFilePath)

  after(() => delete global.configFilePath)

  // Keep tests hermetic: env vars override the config file in getConfig().
  beforeEach(() => {
    setEnv({})
    for (const k of ['SWAGGERHUB_URL', 'SWAGGERHUB_API_KEY']) {
      savedEnv[k] = process.env[k]
      delete process.env[k]
    }
  })

  afterEach(() => {
    restoreEnv()
    removeSync(mock.configFilePath) // Will fail silently if file doesn't exist.
  })

  describe('setConfig', () => {
    it('it should update the contents of config file', () => {
      createConfigFile()
      const mockUpdate = {
        ...readJSONSync(mock.configFilePath),
        SWAGGERHUB_URL: 'http://update.test'
      }
      setConfig({ SWAGGERHUB_URL: mockUpdate.SWAGGERHUB_URL })

      expect(isEqual(readJSONSync(mock.configFilePath), mockUpdate))
        .to.equal(true)
    })

    it('should throw an error if it fails to read the file.', () => {
      sinon.stub(fileIO, 'readJSON').throws(new Error('Failed to read'))
      expect(() => setConfig()).to.throw(/failed to read/i)
    })


    it('should throw an error if it fails to write the file', () => {
      sinon.stub(fileIO, 'readJSON').returns({})
      sinon.stub(fileIO, 'writeJSON').throws(new Error('Failed to write'))
      expect(() => setConfig()).to.throw(/failed to write/i)
    })
  })

  describe('getConfig', () => {
    it('it should return the contents of config file', () => {
      createConfigFile()
      expect(isEqual(getConfig(), mock.config)).to.equal(true)
    })

    it('should return the configured Swagger URL from environmental variable', () => {
      createEmptyConfigFile()
      setEnv({ SWAGGERHUB_URL: envShubUrl })
      expect(getConfig().SWAGGERHUB_URL).to.equal(envShubUrl)
    })

    it('should prioritise environmental variable Swagger URL', () => {
      createConfigFile()
      setEnv({ SWAGGERHUB_URL: envShubUrl })
      setConfig({ SWAGGERHUB_API_KEY: 'https://file.swaggerhub.com' })
      expect(getConfig().SWAGGERHUB_URL).to.equal(envShubUrl)
    })

    it('should return the configured API key from environmental variable', () => {
      createEmptyConfigFile()
      setEnv({ SWAGGERHUB_API_KEY: envApiKey })
        expect(getConfig().SWAGGERHUB_API_KEY).to.equal(envApiKey)
    })

    it('should prioritise environmental variable API key', () => {
      createConfigFile()
      setEnv({ SWAGGERHUB_API_KEY: envApiKey })
      setConfig({ SWAGGERHUB_API_KEY: 'abcdef00-file-1234-5678-97e0b583f1b9' })
      expect(getConfig().SWAGGERHUB_API_KEY).to.equal(envApiKey)
    })
  })

  describe('trailing slashes in SWAGGERHUB_URL', () => {
    it('should be removed from the configured url', () => {
      createConfigFileWithConfig({ SWAGGERHUB_URL: 'https://myorg.swaggerhub.com/v1/' })
      expect(getConfig().SWAGGERHUB_URL).to.equal('https://myorg.swaggerhub.com/v1')
    })

    it('should be removed from the environmental variable url', () => {
      createEmptyConfigFile()
      setEnv({ SWAGGERHUB_URL: 'https://myorg.swaggerhub.com/v1//' })
      expect(getConfig().SWAGGERHUB_URL).to.equal('https://myorg.swaggerhub.com/v1')
    })

    it('should not make an on-premise url invalid', () => {
      createConfigFileWithConfig({ SWAGGERHUB_URL: 'https://myorg.swaggerhub.com/v1/' })
      expect(isURLValid()).to.equal(true)
    })
  })

  describe('isURLValid', () => {
    it('it should return true when using saas api url', () => {
      createConfigFileWithConfig({ SWAGGERHUB_URL: 'https://api.swaggerhub.com' })
      expect(isURLValid()).to.equal(true)
    })

    it('it should return true when using lower envs api url', () => {
      createConfigFileWithConfig({ SWAGGERHUB_URL: 'https://api.test.swaggerhub.com' })
      expect(isURLValid()).to.equal(true)
    })

    it('it should return true when using http', () => {
      createConfigFileWithConfig({ SWAGGERHUB_URL: 'http://api.swaggerhub.com' })
      expect(isURLValid()).to.equal(true)
    })

    it('it should return false when incorrect saas url', () => {
      createConfigFileWithConfig({ SWAGGERHUB_URL: 'http://api.swaggerhub.com/apis' })
      expect(isURLValid()).to.equal(false)
    })

    it('it should return false when using saas with /v1 path', () => {
      createConfigFileWithConfig({ SWAGGERHUB_URL: 'http://api.swaggerhub.com/v1' })
      expect(isURLValid()).to.equal(false)
    })

    it('it should return true when using on-premise with /v1 path', () => {
      createConfigFileWithConfig({ SWAGGERHUB_URL: 'http://myorg.swaggerhub.com/v1' })
      expect(isURLValid()).to.equal(true)
    })

    it('it should return true when using Swagger on localhost', () => {
      createConfigFileWithConfig({ SWAGGERHUB_URL: 'http://localhost:8088' })
      expect(isURLValid()).to.equal(true)
    })
  })
})

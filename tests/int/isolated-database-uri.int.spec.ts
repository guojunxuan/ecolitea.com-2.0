import { describe, expect, it } from 'vitest'

import { createIsolatedTestDatabaseURI } from '../helpers/isolatedDatabase'

describe('isolated integration database URI', () => {
  it('keeps the configured local host and port while replacing the database name', () => {
    expect(
      createIsolatedTestDatabaseURI(
        'gjx-luna-assets-run',
        'mongodb://127.0.0.1:27119/gjx-luna-feature-blogs-int',
      ),
    ).toBe('mongodb://127.0.0.1:27119/gjx-luna-assets-run')
    expect(
      createIsolatedTestDatabaseURI('gjx-luna-assets-run', 'mongodb://127.0.0.1:27017/gjx-luna-ci'),
    ).toBe('mongodb://127.0.0.1:27017/gjx-luna-assets-run')
  })

  it('refuses developer and nonlocal database targets', () => {
    expect(() => createIsolatedTestDatabaseURI('isolated', 'mongodb://127.0.0.1:27017/gjx-luna'))
      .toThrow('dedicated test database')
    expect(() => createIsolatedTestDatabaseURI('isolated', 'mongodb://db.example.com:27017/gjx-luna-test'))
      .toThrow('local MongoDB')
  })
})

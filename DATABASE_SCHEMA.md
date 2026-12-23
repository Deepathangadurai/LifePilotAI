# Database

## alerts
- reminder_id: INTEGER (key)
- repeat: VARCHAR(10)
- sent_for: DOUBLE
- attempts: INTEGER

## users
- id: INTEGER (key)
- email: VARCHAR(254)
- name: VARCHAR(80)
- password: VARCHAR(100)

## blocks
- id: INTEGER (key)
- user_id: INTEGER
- day: VARCHAR(10)
- start: VARCHAR(5)
- end: VARCHAR(5)
- title: VARCHAR(200)
- priority: VARCHAR(6)
- status: VARCHAR(7)

## memories
- id: INTEGER (key)
- user_id: INTEGER
- text: VARCHAR(500)

## password_resets
- token: VARCHAR(64) (key)
- user_id: INTEGER
- expires: DOUBLE

## profiles
- user_id: INTEGER (key)
- about: VARCHAR(2000)
- timezone: VARCHAR(60)

## projects
- id: INTEGER (key)
- user_id: INTEGER
- area: VARCHAR(10)
- name: VARCHAR(200)
- notes: VARCHAR(4000)
- deadline: VARCHAR(10)

## push_subscriptions
- endpoint: VARCHAR(600) (key)
- user_id: INTEGER
- data: TEXT

## reminders
- id: INTEGER (key)
- user_id: INTEGER
- text: VARCHAR(200)
- due: DOUBLE

## reviews
- user_id: INTEGER (key)
- day: VARCHAR(10) (key)
- notes: VARCHAR(2000)

## sessions
- token: VARCHAR(64) (key)
- user_id: INTEGER
- expires: DOUBLE

## tasks
- id: INTEGER (key)
- user_id: INTEGER
- title: VARCHAR(200)
- done: BOOLEAN

## steps
- id: INTEGER (key)
- project_id: INTEGER
- title: VARCHAR(200)
- done: BOOLEAN

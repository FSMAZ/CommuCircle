# Connect API Contracts (Phase 1+)

Base: `/v1/me/chat` (auth + PreLaunchGuard). Additive fields are optional for older clients.

## Send message

`POST /conversations/:id/messages`

```json
{ "body": "string", "clientMessageId": "uuid?", "replyToId": "uuid?" }
```

Response includes: `id`, `body`, `createdAt`, `senderAccountId`, `senderName`, `mine`, `clientMessageId`, `type`, `replyTo`, `editedAt`, `deletedAt`, `seq`, `reactions`, optional `deduped`.

## Edit

`PATCH /conversations/:id/messages/:messageId` `{ "body": "string" }`

## Delete

`DELETE /conversations/:id/messages/:messageId` `{ "scope": "everyone"|"sender" }`

## Reactions

`POST|DELETE /conversations/:id/messages/:messageId/reactions` `{ "emoji": "👍" }`

## List messages

`GET /conversations/:id/messages?cursor=&take=&q=`

`q` only applied when server at-rest encryption key is unset (plaintext legacy search).

## Realtime events

`message.created` | `message.updated` | `message.deleted` | `message.reaction` | `typing` | `chat.read`

Engine.IO path: `/socket.io/` · Namespace: `/realtime`

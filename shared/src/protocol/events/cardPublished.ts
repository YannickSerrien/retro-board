import type { Card } from '../../snapshot.ts'

export interface CardPublishedEvent {
  type: 'cardPublished'
  card: Card
}

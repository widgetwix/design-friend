// "photo" in deck.json is a path inside public/, such as "rooms/c01.jpg".
export const photoUrl = (card) => import.meta.env.BASE_URL + card.photo;

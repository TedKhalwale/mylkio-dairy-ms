export function needsReview(listing: { approved: boolean; sold?: boolean; mine: boolean }) {
  return !listing.approved && !listing.sold && !listing.mine;
}

// matching.js - the matching engine (FR-17).
// These are plain functions: no database and no web server in here,
// so they are easy to test (see matching.test.js).

// Pairs of niches that count as "related" (score 0.5 instead of 0).
// To add a pair, add one line.
const RELATED_NICHES = [
  ['Fashion', 'Beauty'],
  ['Food', 'Lifestyle'],
  ['Fitness', 'Lifestyle'],
  ['Travel', 'Lifestyle'],
  ['Beauty', 'Lifestyle'],
  ['Tech', 'Gaming'],
  ['Tech', 'Education'],
];

const ENGAGEMENT_CAP = 6; // an engagement rate of 6% or more counts as excellent
const NEUTRAL_RATING = 0.6; // used when a creator has no ratings yet

// Factor N: 1 for the same niche, 0.5 for a related niche, 0 otherwise.
function nicheMatch(creatorNiche, campaignNiche) {
  if (creatorNiche === campaignNiche) return 1;
  const related = RELATED_NICHES.some(function (pair) {
    return (
      (pair[0] === creatorNiche && pair[1] === campaignNiche) ||
      (pair[1] === creatorNiche && pair[0] === campaignNiche)
    );
  });
  return related ? 0.5 : 0;
}

// Factor F: 1 inside the follower range, lower the further outside it you are.
function followerFit(followers, minFollowers, maxFollowers) {
  if (followers >= minFollowers && followers <= maxFollowers) return 1;
  if (followers < minFollowers) return followers / minFollowers;
  return maxFollowers / followers;
}

// Factor E: engagement rate divided by the cap, never above 1.
function engagementScore(rate) {
  return Math.min(rate / ENGAGEMENT_CAP, 1);
}

// Factor R: average rating out of 5, or a neutral value if there are no ratings.
function ratingScore(avgRating) {
  if (avgRating === null || avgRating === undefined) return NEUTRAL_RATING;
  return avgRating / 5;
}

function round2(number) {
  return Math.round(number * 100) / 100;
}

// Scores one creator for one campaign (FR-17). Returns the score from 0 to 100,
// the points each factor contributed, and a short explanation (FR-19).
// weights looks like {niche: 0.4, follower: 0.25, engagement: 0.25, rating: 0.1}
function scoreCreator(campaign, profile, weights, avgRating) {
  const n = nicheMatch(profile.niche, campaign.niche);
  const f = followerFit(profile.followers, campaign.min_followers, campaign.max_followers);
  const e = engagementScore(profile.engagement_rate);
  const r = ratingScore(avgRating);

  const points = {
    niche: weights.niche * n * 100,
    followerFit: weights.follower * f * 100,
    engagement: weights.engagement * e * 100,
    rating: weights.rating * r * 100,
  };
  const total = points.niche + points.followerFit + points.engagement + points.rating;

  let nicheText = 'different niche';
  if (n === 1) nicheText = 'same niche';
  if (n === 0.5) nicheText = 'related niche';

  let followerText = 'followers within range';
  if (profile.followers < campaign.min_followers) followerText = 'followers below range';
  if (profile.followers > campaign.max_followers) followerText = 'followers above range';

  const ratingText =
    avgRating === null || avgRating === undefined ? 'no ratings yet' : 'rating ' + avgRating + ' out of 5';

  return {
    score: round2(total),
    breakdown: {
      niche: { value: round2(n), points: round2(points.niche) },
      followerFit: { value: round2(f), points: round2(points.followerFit) },
      engagement: { value: round2(e), points: round2(points.engagement) },
      rating: { value: round2(r), points: round2(points.rating) },
    },
    explanation:
      nicheText + ', ' + followerText + ', engagement ' + profile.engagement_rate + '%, ' + ratingText,
  };
}

// Checks admin-entered weights (FR-20). Returns an error message, or null if fine.
function validateWeights(weights) {
  const keys = ['niche', 'follower', 'engagement', 'rating'];
  let sum = 0;
  for (const key of keys) {
    const value = Number(weights[key]);
    if (weights[key] === '' || weights[key] === undefined || isNaN(value) || value < 0 || value > 1) {
      return 'Each weight must be a number from 0 to 1 (problem with ' + key + ').';
    }
    sum += value;
  }
  if (Math.abs(sum - 1) > 0.001) {
    return 'The four weights must add up to 1 (they add up to ' + round2(sum) + ').';
  }
  return null;
}

module.exports = {
  nicheMatch,
  followerFit,
  engagementScore,
  ratingScore,
  scoreCreator,
  validateWeights,
};
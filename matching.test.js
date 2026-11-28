// Unit tests for the matching engine. Run them with:  node --test
const test = require('node:test');
const assert = require('node:assert');
const {
  nicheMatch,
  followerFit,
  engagementScore,
  ratingScore,
  scoreCreator,
  validateWeights,
} = require('./matching');

const WEIGHTS = { niche: 0.4, follower: 0.25, engagement: 0.25, rating: 0.1 };
const CAMPAIGN = { niche: 'Fashion', min_followers: 2000, max_followers: 8000 };

// The three worked examples from section 6 of the SRS.
test('creator A scores 91.75', () => {
  const profile = { niche: 'Fashion', followers: 5000, engagement_rate: 4.5 };
  assert.strictEqual(scoreCreator(CAMPAIGN, profile, WEIGHTS, 4.0).score, 91.75);
});

test('creator B scores 69.75', () => {
  const profile = { niche: 'Beauty', followers: 1500, engagement_rate: 6.5 };
  assert.strictEqual(scoreCreator(CAMPAIGN, profile, WEIGHTS, null).score, 69.75);
});

test('creator C scores 31', () => {
  const profile = { niche: 'Gaming', followers: 12000, engagement_rate: 2.0 };
  assert.strictEqual(scoreCreator(CAMPAIGN, profile, WEIGHTS, null).score, 31);
});

test('niche: same is 1, related is 0.5, different is 0', () => {
  assert.strictEqual(nicheMatch('Food', 'Food'), 1);
  assert.strictEqual(nicheMatch('Fashion', 'Beauty'), 0.5);
  assert.strictEqual(nicheMatch('Beauty', 'Fashion'), 0.5); // order does not matter
  assert.strictEqual(nicheMatch('Food', 'Gaming'), 0);
});

test('follower fit: exactly on the limits counts as inside the range', () => {
  assert.strictEqual(followerFit(2000, 2000, 8000), 1);
  assert.strictEqual(followerFit(8000, 2000, 8000), 1);
});

test('follower fit: below the minimum and above the maximum', () => {
  assert.strictEqual(followerFit(1000, 2000, 8000), 0.5);
  assert.strictEqual(followerFit(16000, 2000, 8000), 0.5);
});

test('engagement is capped at 1', () => {
  assert.strictEqual(engagementScore(3), 0.5);
  assert.strictEqual(engagementScore(6), 1);
  assert.strictEqual(engagementScore(12), 1);
  assert.strictEqual(engagementScore(0), 0);
});

test('rating: neutral 0.6 when there are no ratings', () => {
  assert.strictEqual(ratingScore(null), 0.6);
  assert.strictEqual(ratingScore(5), 1);
  assert.strictEqual(ratingScore(2.5), 0.5);
});

test('a perfect creator scores 100', () => {
  const profile = { niche: 'Fashion', followers: 5000, engagement_rate: 9 };
  assert.strictEqual(scoreCreator(CAMPAIGN, profile, WEIGHTS, 5).score, 100);
});

test('changing the weights changes the score', () => {
  const profile = { niche: 'Fashion', followers: 5000, engagement_rate: 0 };
  const onlyNiche = { niche: 1, follower: 0, engagement: 0, rating: 0 };
  assert.strictEqual(scoreCreator(CAMPAIGN, profile, onlyNiche, null).score, 100);
});

test('explanation mentions each factor', () => {
  const profile = { niche: 'Beauty', followers: 1500, engagement_rate: 6.5 };
  const text = scoreCreator(CAMPAIGN, profile, WEIGHTS, null).explanation;
  assert.ok(text.includes('related niche'));
  assert.ok(text.includes('followers below range'));
  assert.ok(text.includes('no ratings yet'));
});

test('weights: valid set passes, wrong total and bad values fail', () => {
  assert.strictEqual(validateWeights(WEIGHTS), null);
  assert.ok(validateWeights({ niche: 0.5, follower: 0.5, engagement: 0.5, rating: 0.5 }));
  assert.ok(validateWeights({ niche: -0.1, follower: 0.5, engagement: 0.5, rating: 0.1 }));
  assert.ok(validateWeights({ niche: 'abc', follower: 0.25, engagement: 0.25, rating: 0.1 }));
  assert.ok(validateWeights({ niche: 0.4, follower: 0.25, engagement: 0.25 }));
});
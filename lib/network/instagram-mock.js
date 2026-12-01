/**
 * Local test data only (NETWORK_IG_MOCK=1, never in production).
 * Shapes match the Instagram API response; captions are placeholders, not TRF copy.
 */
const mock = [
  {
    id: "900001",
    caption: "Test reel one\nArsenal fans at the bar #arsenal #trf",
    media_type: "VIDEO",
    media_product_type: "REELS",
    media_url: "https://ig.test/reel1.mp4",
    thumbnail_url: "https://ig.test/thumb1.jpg",
    permalink: "https://www.instagram.com/reel/test1/",
    timestamp: "2026-11-30T18:00:00+0000",
  },
  {
    id: "900002",
    caption: "Test photo post with Chelsea fans @thereflectivefootball",
    media_type: "IMAGE",
    media_product_type: "FEED",
    media_url: "https://ig.test/photo1.jpg",
    permalink: "https://www.instagram.com/p/test2/",
    timestamp: "2026-11-29T18:00:00+0000",
  },
  {
    id: "900003",
    caption: "Test carousel",
    media_type: "CAROUSEL_ALBUM",
    media_product_type: "FEED",
    media_url: "https://ig.test/photo2.jpg",
    permalink: "https://www.instagram.com/p/test3/",
    timestamp: "2026-11-28T18:00:00+0000",
    children: {
      data: [
        { media_type: "IMAGE", media_url: "https://ig.test/photo2.jpg" },
        { media_type: "VIDEO", media_url: "https://ig.test/reel1.mp4", thumbnail_url: "https://ig.test/thumb1.jpg" },
        { media_type: "IMAGE", media_url: "https://ig.test/photo1.jpg" },
      ],
    },
  },
  {
    id: "900004",
    caption: "Test reel with licensed music (no media_url)",
    media_type: "VIDEO",
    media_product_type: "REELS",
    thumbnail_url: "https://ig.test/thumb1.jpg",
    permalink: "https://www.instagram.com/reel/test4/",
    timestamp: "2026-11-27T18:00:00+0000",
  },
];

export default mock;

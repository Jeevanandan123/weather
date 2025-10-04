import axios from 'axios';

const GNEWS_API_KEY = 'c355b9b3300ee8346d8e8014ecf1dcd3'; // Use the correct key

export type NewsItem = { 
  title: string; 
  description: string; 
  url: string;
  source: string;
  image: string;
  publishedAt: string;
};

const http = axios.create({ timeout: 15000 });

export async function fetchNews(categories: string[]): Promise<NewsItem[]> {
  const selectedCategories = categories.length > 0 ? categories : ['general'];
  
  try {
    const newsPromises = selectedCategories.map(async (category) => {
      const url = `https://gnews.io/api/v4/top-headlines?lang=en&country=us&topic=${category}&apikey=${GNEWS_API_KEY}&max=20`;
      
      console.log(`[NewsAPI] Fetching news for category: ${category}`);
      const { data } = await http.get(url);
      console.log(`[NewsAPI] fetched ${data?.articles?.length || 0} articles for category: ${category}`);
      return data?.articles ?? [];
    });

    const articlesArrays = await Promise.all(newsPromises);
    const allArticles = articlesArrays.flat();
    
    console.log(`[NewsAPI] Total articles before filtering: ${allArticles.length}`);
    
    const newsItems: NewsItem[] = [];
    
    // Process ALL articles without limiting
    for (const article of allArticles) {
      if (article.title && article.url && article.url !== '#') {
        const { cleanTitle, source } = extractSourceFromTitle(article.title);
        
        newsItems.push({
          title: cleanTitle,
          description: cleanDescription(article.description || 'No description available'),
          url: article.url,
          source: article.source?.name || source || 'Unknown Source',
          image: article.image || getFallbackImage(cleanTitle),
          publishedAt: article.publishedAt || new Date().toISOString()
        });
      }
    }
    
    // Remove duplicates based on URL
    const uniqueNewsItems = newsItems.filter((item, index, self) => 
      index === self.findIndex((t) => t.url === item.url)
    );
    
    console.log(`[NewsService] Returning ${uniqueNewsItems.length} unique articles for categories: ${selectedCategories.join(', ')}`);
    
    if (uniqueNewsItems.length === 0) {
      console.log('[NewsService] No articles found, using fallback news');
      // return getFallbackNews();
    }
    
    return uniqueNewsItems;

  } catch (err: any) {
    console.log('[NewsAPI] error:', err.message);
    console.log('[NewsAPI] error details:', err.response?.data);
    // Return diverse fallback news if API fails
    return getDiverseFallbackNews();
  }
}

// Extract source and clean title
function extractSourceFromTitle(originalTitle: string): { cleanTitle: string; source: string } {
  let title = originalTitle;
  let source = 'Unknown Source';
  
  const patterns = [
    /\s-\s(Reuters|CNN|BBC News|Associated Press|AP|The Washington Post|Fox News|NBC News|CBS News|ABC News|The Guardian|The New York Times|USA Today|NPR|ESPN|Bloomberg|Forbes|Business Insider|TechCrunch|Mashable|Wired)$/,
    /\s\|\s(Reuters|CNN|BBC News|Associated Press|AP|The Washington Post|Fox News|NBC News|CBS News|ABC News|The Guardian|The New York Times|USA Today|NPR|ESPN|Bloomberg|Forbes|Business Insider|TechCrunch|Mashable|Wired)$/,
    /\s(Reuters|CNN|BBC News|Associated Press|AP|The Washington Post|Fox News|NBC News|CBS News|ABC News|The Guardian|The New York Times|USA Today|NPR|ESPN|Bloomberg|Forbes|Business Insider|TechCrunch|Mashable|Wired)\s*$/
  ];
  
  for (const pattern of patterns) {
    const match = title.match(pattern);
    if (match) {
      source = match[1];
      title = title.replace(pattern, '').trim();
      break;
    }
  }
  
  return { cleanTitle: title, source };
}

// Clean description
function cleanDescription(description: string): string {
  if (!description || description === 'No description available') {
    return 'Stay informed with the latest news updates from around the world.';
  }
  
  let cleaned = description.replace(/^(Reuters|CNN|BBC News|AP)\s*[-\s]*/i, '').trim();
  
  if (cleaned.length > 150) {
    cleaned = cleaned.substring(0, 150) + '...';
  }
  
  return cleaned;
}

// Get fallback image based on news category
function getFallbackImage(title: string): string {
  const images = [
    'https://images.unsplash.com/photo-1585829365295-ab7cd400c63e?w=400&h=200&fit=crop',
    'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=400&h=200&fit=crop',
    'https://images.unsplash.com/photo-1495020689067-958852a7765e?w=400&h=200&fit=crop',
    'https://images.unsplash.com/photo-1586339949916-3e9457bef6d3?w=400&h=200&fit=crop',
    'https://images.unsplash.com/photo-1476242906366-d8eb64c2f661?w=400&h=200&fit=crop',
    'https://images.unsplash.com/photo-1569163139394-de44cb54d5a8?w=400&h=200&fit=crop',
    'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=400&h=200&fit=crop',
    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=400&h=200&fit=crop',
    'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=400&h=200&fit=crop',
    'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=400&h=200&fit=crop'
  ];
  
  return images[Math.floor(Math.random() * images.length)];
}

// More diverse fallback news data in case API fails
function getDiverseFallbackNews(): NewsItem[] {
  const fallbackNews = [
    // General News
    {
      title: "Global Leaders Meet for Annual Summit on Economic Cooperation",
      description: "World leaders gather to discuss international trade agreements and economic partnerships in the post-pandemic era.",
      url: "https://example.com/news/international-summit",
      source: "Global News Network",
      image: "https://images.unsplash.com/photo-1569163139394-de44cb54d5a8?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() // 2 hours ago
    },
    {
      title: "Community Initiative Aims to Plant One Million Trees by 2025",
      description: "Local environmental groups launch ambitious reforestation project across urban areas to combat climate change effects.",
      url: "https://example.com/news/environment-project",
      source: "Eco Watch",
      image: "https://images.unsplash.com/photo-1476242906366-d8eb64c2f661?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString() // 4 hours ago
    },

    // Technology News
    {
      title: "New Smartphone Features Revolutionary Battery Technology",
      description: "Tech company unveils mobile device with battery that lasts up to one week on a single charge, setting new industry standards.",
      url: "https://example.com/news/tech-battery",
      source: "Tech Innovations Daily",
      image: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString() // 1 hour ago
    },
    {
      title: "Cybersecurity Experts Warn About New Phishing Techniques",
      description: "Digital security firms alert users about sophisticated new email scams targeting remote workers and online banking customers.",
      url: "https://example.com/news/cybersecurity-alert",
      source: "Digital Security Review",
      image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString() // 6 hours ago
    },

    // Business News
    {
      title: "Stock Markets Reach Record Highs Amid Economic Recovery",
      description: "Global financial markets show strong performance as economic indicators point to sustained post-pandemic recovery trends.",
      url: "https://example.com/news/market-record",
      source: "Financial Times Update",
      image: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString() // 3 hours ago
    },
    {
      title: "Startup Company Secures $50 Million in Funding Round",
      description: "Innovative tech startup receives significant venture capital investment to expand its artificial intelligence platform globally.",
      url: "https://example.com/news/startup-funding",
      source: "Business Insider",
      image: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString() // 8 hours ago
    },

    // Health News
    {
      title: "Breakthrough Medical Treatment Shows Promise in Clinical Trials",
      description: "New therapeutic approach demonstrates significant improvements in patient outcomes for chronic condition treatment.",
      url: "https://example.com/news/medical-breakthrough",
      source: "Health Science Journal",
      image: "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString() // 5 hours ago
    },
    {
      title: "Public Health Campaign Promotes Mental Wellness Awareness",
      description: "National initiative launched to reduce stigma around mental health issues and improve access to support services.",
      url: "https://example.com/news/mental-health",
      source: "Wellness Today",
      image: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString() // 7 hours ago
    },

    // Sports News
    {
      title: "Underdog Team Advances to Championship Finals",
      description: "Surprise victory sends unexpected contender to the national sports championship after stunning semifinal performance.",
      url: "https://example.com/news/sports-upset",
      source: "Sports Central",
      image: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() // 2 hours ago
    },
    {
      title: "Athlete Breaks World Record in International Competition",
      description: "Olympic champion sets new world standard in track and field event, surpassing previous record by significant margin.",
      url: "https://example.com/news/world-record",
      source: "Global Sports",
      image: "https://images.unsplash.com/photo-1541252260730-0412e8e2108e?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 9 * 60 * 60 * 1000).toISOString() // 9 hours ago
    },

    // Entertainment News
    {
      title: "Award-Winning Film Director Announces New Project",
      description: "Acclaimed filmmaker reveals details about upcoming movie featuring ensemble cast and groundbreaking visual effects.",
      url: "https://example.com/news/film-announcement",
      source: "Entertainment Weekly",
      image: "https://images.unsplash.com/photo-1489599809505-7c6f0e55dabf?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString() // 4 hours ago
    },
    {
      title: "Music Streaming Service Launches Exclusive Artist Content",
      description: "Popular platform introduces new features allowing musicians to share behind-the-scenes content and exclusive releases.",
      url: "https://example.com/news/music-streaming",
      source: "Music Industry News",
      image: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString() // 10 hours ago
    },

    // Science News
    {
      title: "Space Agency Discovers New Planetary System",
      description: "Astronomers identify distant solar system with multiple Earth-like planets in habitable zones around their star.",
      url: "https://example.com/news/space-discovery",
      source: "Science Daily",
      image: "https://images.unsplash.com/photo-1446776653964-20c1d3a81b06?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString() // 12 hours ago
    },
    {
      title: "Research Team Makes Progress in Renewable Energy Storage",
      description: "Scientists develop new battery technology that could significantly improve efficiency of solar and wind power systems.",
      url: "https://example.com/news/energy-storage",
      source: "Innovation Review",
      image: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=400&h=200&fit=crop",
      publishedAt: new Date(Date.now() - 15 * 60 * 60 * 1000).toISOString() // 15 hours ago
    }
  ];

  // Shuffle the fallback news to provide variety
  return fallbackNews.sort(() => 0.5 - Math.random());
}
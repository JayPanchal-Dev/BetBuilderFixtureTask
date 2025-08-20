using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;
using System.Globalization;
using System.Text.Json;

namespace BetBuilderFixtureTask.Controllers
{
    [ApiController]
    [Route("api/proxy/[controller]")]
    public class FixturesController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IMemoryCache _cache;

        private const string CacheKey = "fixtures_data";
        private const string FixturesApiUrl = "http://cms.bettorlogic.com/api/BetBuilder/GetFixtures?sports=1";
        private const string SelectionsApiUrl = "http://cms.bettorlogic.com/api/BetBuilder/GetSelections?sports=1";
        private const string MarketsApiUrl = "http://cms.bettorlogic.com/api/BetBuilder/GetMarkets?sports=1";
        private const string DateTimeFormat = "M/d/yyyy h:mm:ss tt";

        public FixturesController(IHttpClientFactory httpClientFactory, IMemoryCache cache)
        {
            _httpClientFactory = httpClientFactory;
            _cache = cache;
        }

        [HttpGet("by-date")]
        public async Task<IActionResult> GetByDate([FromQuery] DateTime date)
        {
            var fixtures = await GetFixturesFromCacheOrApiAsync();

            var filteredFixtures = fixtures
                .Where(f => TryParseDate(f.MatchDate, out var matchDate) && matchDate.Date == date.Date)
                .GroupBy(f => new { f.LeagueId, f.LeagueName })
                .Select(g => new
                {
                    g.Key.LeagueId,
                    g.Key.LeagueName,
                    Fixtures = g.OrderBy(f => TryParseKickoff(f.KickOffUtc)).ToList()
                })
                .ToList();

            return Ok(filteredFixtures);
        }

        [HttpGet("by-id")]
        public async Task<IActionResult> GetById([FromQuery] int matchId)
        {
            var fixtures = await GetFixturesFromCacheOrApiAsync();

            var fixture = fixtures.FirstOrDefault(f => f.MatchId == matchId.ToString());
            if (fixture == null)
            {
                return NotFound(new { message = "Fixture not found" });
            }

            return Ok(fixture);
        }

        private async Task<List<FixtureDto>> GetFixturesFromCacheOrApiAsync()
        {
            if (_cache.TryGetValue(CacheKey, out List<FixtureDto> cachedFixtures))
                return cachedFixtures;

            var client = _httpClientFactory.CreateClient();
            var response = await client.GetAsync(FixturesApiUrl);

            if (!response.IsSuccessStatusCode)
                throw new HttpRequestException($"Failed to fetch data. StatusCode: {response.StatusCode}");

            var json = await response.Content.ReadAsStringAsync();

            var fixtures = JsonSerializer.Deserialize<List<FixtureDto>>(json,
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? new List<FixtureDto>();

            _cache.Set(CacheKey, fixtures, TimeSpan.FromMinutes(5));
            return fixtures;
        }

        [HttpGet("legs-selections")]
        public async Task<IActionResult> GetLegsSelections()
        {
            var selections = await FetchApiDataAsync<List<LegsSelection>>(SelectionsApiUrl);
            return Ok(selections);
        }

        [HttpGet("selections")]
        public async Task<IActionResult> GetSelections()
        {
            var selections = await FetchApiDataAsync<List<Selection>>(MarketsApiUrl);
            return Ok(selections);
        }

        [HttpGet("betbuilderbets")]
        public async Task<IActionResult> GetBetBuilderBets()
        {
            var bets = await FetchApiDataAsync<List<Selection>>(MarketsApiUrl);
            return Ok(bets);
        }

        [HttpGet("getfixture")]
        public async Task<IActionResult> GetFixture(
            [FromQuery] int id,
            [FromQuery] int legs,
            [FromQuery] int marketId,
            [FromQuery] string language = "en")
        {
            var url =
                $"http://cms.bettorlogic.com/api/BetBuilder/GetBetBuilderBets?sports=1&matchId={id}&marketId={marketId}&legs={legs}&language={language}";

            var client = _httpClientFactory.CreateClient();
            var response = await client.GetAsync(url);

            if (!response.IsSuccessStatusCode)
                return StatusCode((int)response.StatusCode, "Failed to fetch data from upstream API.");

            var json = await response.Content.ReadAsStringAsync();
            var parsed = JsonDocument.Parse(json);

            return Ok(parsed);
        }

        private static bool TryParseDate(string dateString, out DateTime date) =>
            DateTime.TryParseExact(dateString, DateTimeFormat, CultureInfo.InvariantCulture,
                DateTimeStyles.None, out date);

        private static DateTime TryParseKickoff(string kickoffString) =>
            DateTime.TryParseExact(kickoffString, DateTimeFormat, CultureInfo.InvariantCulture,
                DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal, out var kickoff)
                ? kickoff
                : DateTime.MaxValue;

        private async Task<T?> FetchApiDataAsync<T>(string url)
        {
            var client = _httpClientFactory.CreateClient();
            var response = await client.GetAsync(url);

            if (!response.IsSuccessStatusCode)
                throw new HttpRequestException($"Failed to fetch data. StatusCode: {response.StatusCode}");

            var json = await response.Content.ReadAsStringAsync();
            return JsonSerializer.Deserialize<T>(json, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        }
    }
}

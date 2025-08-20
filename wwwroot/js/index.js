const datePicker = document.getElementById('datePicker');
const fixtureContainer = document.getElementById('fixtureContainer');
const today = new Date();

// --- Utility functions ---
const formatDay = date => date.toLocaleString('en-US', { weekday: 'short' });
const formatDate = date => `${date.getDate()} ${date.toLocaleString('en-US', { month: 'short' })}`;

const clearDateSelection = () => {
    document.querySelectorAll('#datePicker button').forEach(btn => btn.classList.remove("active"));
};

// --- Render fixtures ---
function renderFixtures(groupedLeagues) {
    if (!groupedLeagues || groupedLeagues.length === 0) {
        fixtureContainer.innerHTML = '<p>No fixtures found.</p>';
        return;
    }

    const html = groupedLeagues.map(league => `
        <div class="league-card">
            <div class="league-header">${league.leagueName}</div>
            <div>
                ${league.fixtures.map(match => {
        const { formattedDate, formattedTime } = formatUtcToLocal(match.kickOffUtc);
        return `
                        <div class="match-row" onclick="window.location='/Details/${match.matchId}'">
                            <span>
                                ${match.team1Name} 
                                <strong>${formattedDate} ${formattedTime}</strong> 
                                ${match.team2Name}
                            </span>
                        </div>
                    `;
    }).join('')}
            </div>
        </div>
    `).join('');

    fixtureContainer.innerHTML = html;
}

// --- Loader ---
function showLoader() {
    fixtureContainer.innerHTML = `
        <div class="d-flex justify-content-center align-items-center" style="height:200px;">
            <div class="spinner-border text-danger" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
        </div>
    `;
}

// --- Load fixtures from API ---
async function loadFixtures(dateStr) {
    showLoader();

    try {
        const response = await fetch(`/api/proxy/fixtures/by-date?date=${dateStr}`);
        if (!response.ok) throw new Error("Failed to fetch fixtures");

        const grouped = await response.json();
        renderFixtures(grouped);

        sessionStorage.setItem("selectedDate", dateStr);
    } catch (error) {
        fixtureContainer.innerHTML = `<p class="text-danger">Error: ${error.message}</p>`;
    }
}

// --- Setup date picker ---
const savedDate = sessionStorage.getItem("selectedDate");
let initialDate = savedDate ? new Date(savedDate) : today;
const initialDateStr = initialDate.toISOString().split('T')[0];

for (let i = 0; i <= 7; i++) {
    const date = new Date();
    date.setDate(today.getDate() + i);

    const button = document.createElement('button');
    button.textContent = `${formatDay(date)} ${formatDate(date)}`;
    button.dataset.value = date.toISOString().split('T')[0];
    button.classList.add("date-btn");

    //Mark saved date as active OR default today
    if (button.dataset.value === initialDateStr) {
        button.classList.add("active");
    }

    button.addEventListener('click', async (e) => {
        clearDateSelection();
        e.target.classList.add("active");
        await loadFixtures(e.target.dataset.value);
    });

    datePicker.appendChild(button);
}

// --- Initial load (saved date or today's fixtures) ---
loadFixtures(initialDateStr);

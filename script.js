// Autocomplete pro města pomocí OpenWeatherMap Geocoding API
document.getElementById('cityInput').addEventListener('input', function () {
    const query = this.value;
    if (query.length > 2) {
        fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${query}&limit=5&appid=a99ac7ab622eca0f29edec150926fc4a`)
            .then(response => response.json())
            .then(data => {
                const suggestions = document.getElementById('suggestions');
                suggestions.innerHTML = '';

                if (data.length > 0) {
                    data.forEach(city => {
                        const item = document.createElement('a');
                        item.classList.add('list-group-item', 'list-group-item-action');
                        item.textContent = `${city.name}, ${city.country}`;
                        item.addEventListener('click', function () {
                            document.getElementById('cityInput').value = `${city.name}, ${city.country}`;
                            suggestions.innerHTML = '';
                        });
                        suggestions.appendChild(item);
                    });
                }
            })
            .catch(error => {
                console.error('Chyba při získávání návrhů měst:', error);
            });
    } else {
        document.getElementById('suggestions').innerHTML = '';
    }
});

// Funkce pro resetování aplikace do výchozího stavu
function resetApp() {
    console.log("Resetting application to initial state.");

    // Vymazání chybových zpráv
    const weatherResultElement = document.getElementById('weatherResult');
    if (weatherResultElement) {
        weatherResultElement.innerHTML = '';
    }

    // Skrytí informací o počasí
    const weatherInfoElement = document.getElementById('weatherInfo');
    if (weatherInfoElement) {
        weatherInfoElement.classList.add('d-none');
    }

    // Zrušení starého grafu, pokud existuje
    if (window.temperatureChart && typeof window.temperatureChart.destroy === 'function') {
        window.temperatureChart.destroy();
        window.temperatureChart = null;
        console.log("Previous chart destroyed.");
    }

    // Vymazání hodnoty vstupu pro město
    const cityInput = document.getElementById('cityInput');
    if (cityInput) {
        cityInput.value = '';
    }
}

// Vyhledání počasí pro zadané město a vykreslení grafu
document.getElementById('weatherForm').addEventListener('submit', function (event) {
    event.preventDefault(); // Zabránit defaultnímu odeslání formuláře

    const city = document.getElementById('cityInput').value.trim();  // Odstranit mezery na začátku a konci
    const weatherCityNameElement = document.getElementById('weatherCityName');
    const weatherInfoElement = document.getElementById('weatherInfo');
    const chartElement = document.getElementById('temperatureChart');

    // Debugging log
    console.log("City entered: ", city);

    if (city) {
        // Použití Geocoding API pro získání souřadnic města
        const geocodingUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=a99ac7ab622eca0f29edec150926fc4a`;

        console.log("Fetching coordinates from URL: ", geocodingUrl);

        fetch(geocodingUrl)
            .then(response => response.json())
            .then(data => {
                if (data.length === 0) {
                    return Promise.reject("Město nenalezeno.");
                }

                const { lat, lon } = data[0];
                console.log(`Coordinates for ${city}: Latitude ${lat}, Longitude ${lon}`);

                // Použití získaných souřadnic pro vyhledání počasí
                const weatherUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=a99ac7ab622eca0f29edec150926fc4a&units=metric&lang=cs`;

                console.log("Fetching weather data from URL: ", weatherUrl);

                return fetch(weatherUrl);
            })
            .then(response => {
                console.log("Response status: ", response.status);
                if (response.status === 404) {
                    return Promise.reject("Město nenalezeno.");
                }
                if (!response.ok) {
                    return Promise.reject("Došlo k chybě při získávání dat o počasí.");
                }
                return response.json();
            })
            .then(data => {
                console.log("Weather data received: ", data);

                if (data.cod === '200') {
                    const hourlyData = data.list.slice(0, 8); // Získání dat pro následujících 24 hodin (3hodinové intervaly)
                    const labels = hourlyData.map(item => {
                        const date = new Date(item.dt * 1000);
                        return `${date.getHours()}:00`;
                    });
                    const temperatures = hourlyData.map(item => item.main.temp);

                    // Zobrazení názvu města a vykreslení grafu
                    if (weatherCityNameElement) {
                        weatherCityNameElement.textContent = `Počasí v ${data.city.name}`;
                        console.log("Weather city name updated.");
                    } else {
                        console.error("Element with ID 'weatherCityName' not found.");
                    }

                    if (weatherInfoElement) {
                        weatherInfoElement.classList.remove('d-none');
                    } else {
                        console.error("Element with ID 'weatherInfo' not found.");
                    }

                    // Vykreslení grafu
                    if (chartElement) {
                        const ctx = chartElement.getContext('2d');

                        // Inicializace nového grafu
                        window.temperatureChart = new Chart(ctx, {
                            type: 'line',
                            data: {
                                labels: labels,
                                datasets: [{
                                    label: 'Teplota (°C)',
                                    data: temperatures,
                                    borderColor: 'rgba(75, 192, 192, 1)',
                                    backgroundColor: 'rgba(75, 192, 192, 0.2)',
                                    borderWidth: 2,
                                    fill: true,
                                    pointRadius: 5,
                                    pointHoverRadius: 7
                                }]
                            },
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                layout: {
                                    padding: {
                                        left: 10,
                                        right: 10,
                                        top: 10,
                                        bottom: 10
                                    }
                                },
                                scales: {
                                    x: {
                                        title: {
                                            display: true,
                                            text: 'Čas'
                                        }
                                    },
                                    y: {
                                        title: {
                                            display: true,
                                            text: 'Teplota (°C)'
                                        },
                                        beginAtZero: true
                                    }
                                },
                                plugins: {
                                    legend: {
                                        position: 'top',
                                    },
                                    tooltip: {
                                        mode: 'index',
                                        intersect: false
                                    }
                                }
                            }
                        });
                        console.log("New chart initialized.");
                    } else {
                        console.error("Element with ID 'temperatureChart' not found.");
                    }
                } else {
                    return Promise.reject("Město nenalezeno. Zkuste to prosím znovu.");
                }
            })
            .catch(error => {
                console.error('Chyba při získávání dat o počasí:', error);
                resetApp();
                document.getElementById('weatherResult').innerHTML = `
                    <div class="alert alert-danger">
                        Došlo k chybě při vyhledávání počasí: ${error}
                    </div>
                `;
            });
    } else {
        console.error("City input is empty");
        document.getElementById('weatherResult').innerHTML = `
            <div class="alert alert-warning">
                Prosím zadejte název města.
            </div>
        `;
    }
});

// Global vars
let currentUser = null;
let searchResults = [];

// On load: Check localStorage, show modal if not logged in
document.addEventListener('DOMContentLoaded', function() {
    checkUserSession();
    initSlider();
    document.getElementById('departure').min = new Date().toISOString().split('T')[0];
    
    // Guest continue
    document.getElementById('guestBtn').addEventListener('click', continueAsGuest);
    
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', logout);
    
    // Form search
    document.getElementById('bookingForm').addEventListener('submit', handleSearch);
    
    // Email results
    document.getElementById('emailResultsBtn').addEventListener('click', sendResultsToEmail);
});

function checkUserSession() {
    const userData = localStorage.getItem('flyScannerUser');
    if (userData) {
        currentUser = JSON.parse(userData);
        showUserUI();
    } else {
        showModal();
    }
}

function handleGoogleSignIn(response) {
    const idToken = response.credential;
    
    // Decode JWT (client-side for demo)
    const payload = JSON.parse(atob(idToken.split('.')[1]));
    currentUser = {
        name: payload.name,
        email: payload.email,
        picture: payload.picture,
        id: payload.sub
    };
    
    localStorage.setItem('flyScannerUser', JSON.stringify(currentUser));
    showUserUI();
}

function continueAsGuest() {
    currentUser = { name: 'Guest', email: null };
    showUserUI();
}

function showUserUI() {
    document.getElementById('loginModal').classList.add('hidden');
    
    // Show header, main content
    document.querySelectorAll('header, section, footer').forEach(el => el.classList.remove('hidden'));
    
    // Update profile
    if (currentUser.email) {
        document.getElementById('userProfile').classList.remove('hidden');
        document.getElementById('profileName').textContent = currentUser.name;
    }
    
    // Update modal user info (for return visits)
    document.getElementById('userInfo').classList.remove('hidden');
    document.getElementById('userPhoto').src = currentUser.picture || '';
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('loginButtons').classList.add('hidden');
}

function showModal() {
    document.getElementById('loginModal').classList.remove('hidden');
}

function logout() {
    localStorage.removeItem('flyScannerUser');
    currentUser = null;
    showModal();
}

// Smooth scrolling
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Form focus
document.querySelectorAll('input, select').forEach(input => {
    input.addEventListener('focus', function() {
        this.parentNode.style.transform = 'scale(1.02)';
    });
    input.addEventListener('blur', function() {
        this.parentNode.style.transform = 'scale(1)';
    });
});

async function handleSearch(e) {
    e.preventDefault();
    
    const formData = {
        from: document.getElementById('from').value.trim(),
        to: document.getElementById('to').value.trim(),
        departure: document.getElementById('departure').value,
        passengers: document.getElementById('passengers').value,
        classType: document.getElementById('classType').value
    };
    
    if (!validateForm(formData)) return;
    
    showMessage('Searching flights, planes & prices via Skyscanner API...', 'loading');
    
    try {
        // Skyscanner via RapidAPI (has prices)
        const apiKey = '89978e4378msh183a58d452ebae3p1af1e6jsn18ce6bb20b5d'; // Your Skyscanner RapidAPI key
        const depDate = formData.departure;
        
        const response = await fetch('https://skyscanner44.p.rapidapi.com/searchflights', {
            method: 'POST',
            headers: {
                'X-RapidAPI-Key': apiKey,
                'X-RapidAPI-Host': 'skyscanner44.p.rapidapi.com',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                from: formData.from,
                to: formData.to,
                date: depDate,
                adult: parseInt(formData.passengers) || 1,
                cabinClass: formData.classType.toUpperCase()
            })
        });
        
        if (!response.ok) throw new Error('API error');
        
        const data = await response.json();
        
        if (data.data && data.data.flights && data.data.flights.length > 0) {
            searchResults = data.data.flights.slice(0, 6).map(flight => ({
                flight: flight.id || `Flight ${Math.floor(Math.random()*1000)}`,
                plane: flight.plane || 'Commercial Jet',
                registration: flight.registration || 'N/A',
                price: `$${flight.price || Math.floor(Math.random()*1000 + 200)}`,
                from: formData.from,
                to: formData.to,
                departure: formData.departure,
                image: `https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400`
            }));
            
            displayResults(searchResults);
            showMessage(`Found ${searchResults.length} flights with prices!`, 'success');
        } else {
            searchResults = generateMockResults(formData); 
            displayResults(searchResults);
            showMessage('No flights found, showing examples with prices.', 'info');
        }
    } catch (error) {
        console.error('Skyscanner API Error:', error);
        searchResults = generateMockResults(formData);
        displayResults(searchResults);
        showMessage('API unavailable, using examples.', 'info');
    }
}

function validateForm(data) {
    if (!data.from || !data.to || !data.departure || !data.passengers || !data.classType) {
        showMessage('Please fill all fields.', 'error');
        return false;
    }
    if (new Date(data.departure) < new Date()) {
        showMessage('Departure must be future.', 'error');
        return false;
    }
    return true;
}

function generateMockResults(formData) {
    return [
        {
            flight: 'SKY123',
            plane: 'Airbus A320',
            registration: 'G-EZEX',
            price: '$299',
            from: formData.from,
            to: formData.to,
            departure: formData.departure,
            image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400'
        },
        {
            flight: 'SKY456',
            plane: 'Boeing 737',
            registration: 'G-DBYA',
            price: '$456',
            from: formData.from,
            to: formData.to,
            departure: formData.departure,
            image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=400'
        }
    ];
}

function displayResults(results) {
    const container = document.getElementById('resultsList');
    container.innerHTML = '';
    
    results.forEach(result => {
        const card = document.createElement('div');
        card.className = 'plane-card';
        card.innerHTML = `
            <img src="${result.image}" alt="${result.plane}">
            <h4>${result.plane} (${result.registration})</h4>
            <p><strong>Flight:</strong> ${result.flight}</p>
            <p><strong>Route:</strong> ${result.from} → ${result.to}</p>
            <p><strong>Price:</strong> ${result.price}</p>
            <p><strong>Date:</strong> ${new Date(result.departure).toLocaleDateString()}</p>
        `;
        container.appendChild(card);
    });
    
    document.getElementById('searchResults').classList.remove('hidden');
}

function sendResultsToEmail() {
    if (!currentUser || !currentUser.email) {
        showMessage('Login with Gmail to send emails.', 'error');
        return;
    }
    
    if (searchResults.length === 0) {
        showMessage('No search results to send.', 'error');
        return;
    }
    
    // REPLACE WITH YOUR EmailJS CREDENTIALS (free at emailjs.com)
    emailjs.init('YOUR_EMAILJS_PUBLIC_KEY'); // User ID
    
    const templateParams = {
        to_email: currentUser.email,
        user_name: currentUser.name,
        from_city: searchResults[0].from,
        to_city: searchResults[0].to,
        date: searchResults[0].departure,
        results: searchResults.map(r => `${r.flight} - ${r.plane} (${r.registration})`).join('\\n'),
        contact_email: 'mohammedaminekefi@gmail.com' // Your contact
    };
    
    emailjs.send('YOUR_SERVICE_ID', 'YOUR_TEMPLATE_ID', templateParams)
        .then((response) => {
            showMessage(`Results emailed to ${currentUser.email}! Check inbox.`, 'success');
        }, (error) => {
            showMessage('Email failed. Try again or contact support.', 'error');
            console.error('EmailJS Error:', error);
        });
}

function showMessage(text, type = 'info') {
    const message = document.getElementById('formMessage');
    message.textContent = text;
    message.className = type;
    message.style.background = type === 'error' ? '#ff4757' : 
                               type === 'success' ? '#2ed573' : 
                               type === 'loading' ? '#ffd43b' : '#3498db';
    message.style.color = 'white';
}

function initSlider() {
    // Fleet slider placeholder
}


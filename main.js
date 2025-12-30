(function(){
  // ====== PAGE MANAGEMENT ======
  const $ = id => document.getElementById(id);

  // Get all sections and logout buttons
  const sections = {
    loginSection: $('loginSection'),
    dashboardSection: $('dashboardSection'),
    schemesSection: $('schemesSection'),
    impactSection: $('impactSection'),
  };
  const navBtnSelectors = '.nav-btn';
  const logoutButtons = [
    $('logoutDashBtn'), $('logoutSchemesBtn'), $('logoutImpactBtn')
  ];

  // Utility to switch page
  function showPage(pageId) {
    for (let key in sections) sections[key].style.display = 'none';
    sections[pageId].style.display = '';
    // Nav highlight
    document.querySelectorAll(navBtnSelectors).forEach(btn=>{
      btn.classList.toggle('active', (btn.dataset.page===pageId));
    });
  }

  // Route protection
  function requireLogin(pageId) {
    if (localStorage.getItem('isLoggedIn')==='true') {
      // Set farmer data on dashboard if needed
      if (pageId==='dashboardSection') {
        $('farmerNameDisplay').textContent = localStorage.getItem('farmerName') || '';
        $('farmerLocationDisplay').textContent = localStorage.getItem('farmerLocation') || '';
      }
      showPage(pageId);
      if (pageId==='impactSection') animateImpactCards();
    } else {
      showPage('loginSection');
    }
  }

  // On page load, show page
  function onLoadShow(defaultPage) {
    if (localStorage.getItem('isLoggedIn')==='true') {
      requireLogin(defaultPage);
    } else {
      showPage('loginSection');
    }
  }

  // ====== LOGIN LOGIC ======
  if ($('loginForm')) {
    $('loginForm').onsubmit = function(e) {
      e.preventDefault();
      const name = $('farmerName').value.trim(), loc = $('farmerLocation').value.trim();
      if (!name || !loc) {
        $('loginError').textContent = "All fields are required.";
        return;
      }
      localStorage.setItem('isLoggedIn','true');
      localStorage.setItem('farmerName', name);
      localStorage.setItem('farmerLocation', loc);
      $('loginError').textContent = "";
      requireLogin('dashboardSection');
    }
  }

  // ====== LOGOUT LOGIC ======
  logoutButtons.forEach(btn=>{
    if (btn) btn.onclick = function(e){
      e.preventDefault();
      localStorage.clear();
      showPage('loginSection');
    }
  });

  // ====== NAVIGATION (dashboard, schemes, impact) ======
  document.body.addEventListener('click', function(e){
    // Only nav btns
    const btn = e.target.closest('.nav-btn');
    if (!btn) return;
    if (!btn.dataset.page) return;
    e.preventDefault();
    requireLogin(btn.dataset.page);
  });

  // Show dashboard on login if already logged in
  onLoadShow('dashboardSection');

  // ====== DASHBOARD MODULES ======
  // Crop Recommendation
  if ($('cropRecForm')) {
    $('cropRecForm').onsubmit = function(e){
      e.preventDefault();
      const season = $('season').value, soil = $('soilType').value;
      let rec = "Try growing: ";
      if (season==="Kharif" && soil==="Alluvial") rec += "Paddy, Jowar";
      else if (season==="Rabi" && soil==="Black") rec += "Wheat, Gram";
      else if (season==="Zaid" && soil==="Sandy") rec += "Watermelon";
      else if (soil==="Loamy") rec += "Maize, Sugarcane";
      else rec += "Pulses, Oilseeds";
      $('cropOutput').textContent = rec;
    }
  }

  // Fertilizer & Pesticide Guide
  if ($('cropSelect') && $('fertPestOutput')) {
    const fertGuide = {
      Wheat: "Urea, DAP. Pesticide: Malathion.",
      Rice: "NPK, DAP. Pesticide: Chlorpyrifos.",
      Sugarcane: "Nitrogen, Potash. Pesticide: Imidacloprid.",
      Cotton: "Potash, Superphosphate. Pesticide: Cypermethrin.",
      Maize: "Urea, DAP. Pesticide: Atrazine."
    };
    $('cropSelect').onchange = function() {
      $('fertPestOutput').textContent = fertGuide[this.value] || "";
    };
    $('fertPestOutput').textContent = fertGuide[$('cropSelect').value]; // initial
  }

  // Market Prices
  if ($('marketTableBody')) {
    const prices = [
      { crop:"Wheat", price: "2120" },
      { crop:"Rice", price: "2183" },
      { crop:"Cotton", price: "6300" },
      { crop:"Maize", price: "1870" },
      { crop:"Sugarcane", price: "3050" }
    ];
    $('marketTableBody').innerHTML = prices.map(p => `<tr><td>${p.crop}</td><td>₹${p.price}</td></tr>`).join('');
  }

  // Weather - Demo/Static
  if ($('weatherTemp') && $('weatherHum') && $('weatherRain')) {
    // Here, real API can update these fields as per user's location.
  }

  // ===== AI Farm Assistant =====
  if ($('chatForm')) {
    $('chatForm').onsubmit = function(e){
      e.preventDefault();
      const inp = $('chatInput').value.trim();
      if (!inp) return;
      addChat(inp, true);
      replyBot(inp);
      $('chatInput').value = '';
    };

    function addChat(txt, byUser) {
      const msg = document.createElement('div');
      msg.className = byUser ? 'chat-user' : 'chat-bot';
      msg.textContent = byUser ? `👨‍🌾 ${txt}` : `🤖 ${txt}`;
      $('chatBox').appendChild(msg);
      $('chatBox').scrollTop = $('chatBox').scrollHeight+48;
    }

    // Improved crop Q&A, natural language support
    function replyBot(userMsg) {
      let msg = userMsg.toLowerCase().replace(/\?/g, '');
      let reply = null;
      // Crop segment
      // If user asks about recommended crop OR suitable crop for season/soil
      const match = (kws) => kws.some(kw=>msg.includes(kw));
      if (/(which|suggest|recommend|best|suitable).*crop/.test(msg) || match(['crop', 'grow', 'plant'])) {
        // Try to find season/soil in message
        let crops = null;
        if (msg.includes('kharif') && msg.includes('alluvial'))
          crops = 'Try Paddy or Jowar for Kharif on Alluvial soil.';
        else if (msg.includes('rabi') && msg.includes('black'))
          crops = 'Plant Wheat or Gram for Rabi on Black soil.';
        else if (msg.includes('zaid') && msg.includes('sandy'))
          crops = 'Watermelon is a good option for Zaid season on Sandy soil.';
        else if (msg.includes('loamy'))
          crops = 'Maize and Sugarcane give good results in Loamy soil.';
        else if (msg.match(/kharif/))
          crops = 'Grow Paddy, Bajra, or Maize during Kharif season.';
        else if (msg.match(/rabi/))
          crops = 'Wheat, Mustard, Barley can be grown in Rabi season.';
        else if (msg.match(/zaid/))
          crops = 'Try Watermelon, Cucumber, Muskmelon during Zaid season.';
        else if (msg.match(/alluvial/))
          crops = 'Alluvial soil suits Paddy, Sugarcane, and Jute.';
        else if (msg.match(/black/))
          crops = 'Black soil is best for Cotton and Soybean.';
        else if (msg.match(/red/))
          crops = 'Red soil is good for Millet, Groundnut, and Potato.';
        else if (msg.match(/loamy/))
          crops = 'Maize, Sugarcane, and Pulses are suitable for Loamy soil.';
        else if (msg.match(/sandy/))
          crops = 'Sandy soil is ideal for Watermelon, Peanuts, and Carrots.';
        else 
          crops = 'Popular crops: Wheat, Rice, Maize, based on season and soil. Ask about a specific season or soil type!';
        reply = crops;
      }
      // Fertilizer segment
      else if (msg.includes('fertilizer') || msg.includes('pesticide')) {
        reply = "Most crops: Urea and DAP are common fertilizers; for pest, Cypermethrin is used. Ask about a crop for specifics!";
      }
      // Weather/rain segment
      else if (msg.includes('rain') || msg.includes('weather') || msg.includes('temperature')) {
        reply = "Weather: 31°C, chance of rain this week. For local forecast, ask your district.";
      }
      // Crop price
      else if (msg.includes('price')) {
        reply = "Wheat: ₹2120/quintal, Rice: ₹2183/quintal, Cotton: ₹6300/quintal, Maize: ₹1870/quintal, Sugarcane: ₹3050/quintal.";
      }
      // Greeting etc
      else if (/^hi|hello|namaste|hey|satsri/.test(msg))
        reply = "Hello! Ask me about crops, weather, fertilizer, prices, or government schemes.";
      // Schemes
      else if (msg.includes('scheme') || msg.includes('subsidy')) {
        reply = "You can get info on PM-Kisan, KCC, Fasal Bima and Soil Health Card on the 'Schemes' page!";
      }
      // No answer fallback
      else {
        reply = "Sorry, I couldn't understand. Please ask about crops, weather, soil, fertilizer, price, or schemes.";
      }
      setTimeout(()=>addChat(reply, false), 400);
    }
  }

  // ====== SCHEMES SECTION ======
  if ($('schemesList')) {
    const schemes = [
      {
        name:"PM-Kisan Samman Nidhi",
        eligibility:["Small/Marginal farmers"],
        benefits:["₹6000/year in 3 installments"]
      },
      {
        name:"Kisan Credit Card (KCC)",
        eligibility:["All farmers with cultivable land"],
        benefits:["Easy loan for seeds/fertilizers @low interest"]
      },
      {
        name:"PM Fasal Bima Yojana",
        eligibility:["Enrolled crop growers"],
        benefits:["Crop insurance for losses due to natural calamities"]
      },
      {
        name:"Soil Health Card Scheme",
        eligibility:["All farmers"],
        benefits:["Soil health card with recommendations for nutrients"]
      }
    ];
    $('schemesList').innerHTML = schemes.map(
      s=>`<div class="scheme-card animate">
        <h3>${s.name}</h3>
        <b>Eligibility:</b><ul>${s.eligibility.map(e=>`<li>${e}</li>`).join("")}</ul>
        <b>Benefits:</b><ul>${s.benefits.map(b=>`<li>${b}</li>`).join("")}</ul>
      </div>`
    ).join("");
  }

  // ====== IMPACT CARDS ANIMATION ======
  function animateImpactCards() {
    document.querySelectorAll('.impact-card').forEach(function(card, i){
      setTimeout(()=>card.classList.add('show'), 110*i+100);
    });
  }
  // Animate if already on impact
  if (sections.impactSection && sections.impactSection.style.display!=='none')
    animateImpactCards();
})();
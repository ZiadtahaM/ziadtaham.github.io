
/* Penhallow House demo: availability and pricing, client side only.
   No backend, no network calls. The availability below is example data. */
(function () {
  "use strict";

  var ROOMS = [
    { id: "sea",    name: "Sea Room",    sleeps: 2, low: 145, high: 185, blocked: [[2, 5]] },
    { id: "garden", name: "Garden Room", sleeps: 2, low: 125, high: 165, blocked: [[10, 13]] },
    { id: "family", name: "Family Room", sleeps: 4, low: 195, high: 245, blocked: [[1, 3]] },
    { id: "loft",   name: "Loft Suite",  sleeps: 2, low: 225, high: 285, blocked: [] },
    { id: "single", name: "Single Room", sleeps: 1, low: 95,  high: 125, blocked: [[20, 22]] }
  ];

  var DAY = 86400000;
  var TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);

  function parseDate(value) {
    if (!value) return null;
    var parts = value.split("-");
    if (parts.length !== 3) return null;
    var d = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    return isNaN(d.getTime()) ? null : d;
  }
  function iso(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }
  function addDays(d, n) { return new Date(d.getTime() + n * DAY); }
  function nightsBetween(a, b) { return Math.round((b - a) / DAY); }

  /* High season: 1 June to 30 September, and 20 December to 3 January. */
  function isHigh(d) {
    var m = d.getMonth(), day = d.getDate();
    if (m >= 5 && m <= 8) return true;
    if (m === 11 && day >= 20) return true;
    if (m === 0 && day <= 3) return true;
    return false;
  }

  function rateFor(room, d) { return isHigh(d) ? room.high : room.low; }

  /* Total for the nights from checkIn up to (not including) checkOut. */
  function quote(room, checkIn, checkOut) {
    var nights = nightsBetween(checkIn, checkOut);
    if (nights <= 0) return null;
    var total = 0, highNights = 0, d;
    for (var i = 0; i < nights; i++) {
      d = addDays(checkIn, i);
      total += rateFor(room, d);
      if (isHigh(d)) highNights++;
    }
    return {
      nights: nights,
      total: total,
      nightly: Math.round(total / nights),
      highNights: highNights,
      lowNights: nights - highNights,
      deposit: Math.round(total * 0.25)
    };
  }

  /* Example availability: each room has a couple of booked ranges, measured in
     days from today, so the demo always has something to show. */
  function isBlocked(room, d) {
    var offset = Math.round((d - TODAY) / DAY);
    for (var i = 0; i < room.blocked.length; i++) {
      var from = room.blocked[i][0], to = room.blocked[i][1];
      if (offset >= from && offset <= to) return true;
    }
    return false;
  }
  function roomIsFree(room, checkIn, checkOut) {
    var nights = nightsBetween(checkIn, checkOut);
    for (var i = 0; i < nights; i++) {
      if (isBlocked(room, addDays(checkIn, i))) return false;
    }
    return true;
  }

  function minNights(checkIn) {
    var m = checkIn.getMonth();
    return (m >= 5 && m <= 8) ? 2 : 1;
  }

  function money(n) { return "£" + n.toLocaleString("en-GB"); }
  function longDate(d) {
    return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  }

  function setError(id, message) {
    var el = document.getElementById(id + "-err");
    if (!el) return;
    if (message) { el.textContent = message; el.classList.add("show"); }
    else { el.textContent = ""; el.classList.remove("show"); }
  }

  function checkDates(ci, co) {
    var problems = {};
    if (!ci) problems.ci = "Choose the night you arrive.";
    if (!co) problems.co = "Choose the morning you leave.";
    if (ci && co) {
      if (co <= ci) problems.co = "Check-out has to be after check-in. A booking of zero nights is not a booking.";
      else if (ci < TODAY) problems.ci = "That date has passed. Pick a date from today onwards.";
      else if (nightsBetween(ci, co) < minNights(ci)) {
        problems.co = "The minimum stay for those dates is " + minNights(ci) + " nights.";
      }
    }
    return problems;
  }

  /* ---------------------------------------------------------------- availability page */
  var checkForm = document.getElementById("check-form");
  if (checkForm) {
    var results = document.getElementById("results");
    var rangeErr = document.getElementById("range-err");
    var note = document.getElementById("results-note");

    var ciEl = document.getElementById("ci"), coEl = document.getElementById("co");
    ciEl.value = iso(addDays(TODAY, 7));
    coEl.value = iso(addDays(TODAY, 9));

    checkForm.addEventListener("submit", function (event) {
      event.preventDefault();
      setError("ci", ""); setError("co", "");
      var ci = parseDate(ciEl.value), co = parseDate(coEl.value);
      var problems = checkDates(ci, co);
      setError("ci", problems.ci); setError("co", problems.co);
      if (problems.ci || problems.co) { results.innerHTML = ""; note.hidden = true; return; }

      var guests = (+document.getElementById("adults").value || 1) + (+document.getElementById("children").value || 0);
      var rows = "", free = 0;
      ROOMS.forEach(function (room) {
        var q = quote(room, ci, co);
        var free2 = roomIsFree(room, ci, co);
        var fits = room.sleeps >= guests;
        var status = !fits ? "Too small for " + guests
                   : free2 ? "Free" : "Booked";
        if (fits && free2) free++;
        rows += "<tr><td class='room'>" + room.name + "<span class='small' style='font-size:13px;color:#5c6a6d;display:block'>sleeps " + room.sleeps + "</span></td>" +
                "<td class='num' data-label='Availability'>" + status + "</td>" +
                "<td class='num' data-label='Per night'>" + money(q.nightly) + "</td>" +
                "<td class='num' data-label='Nights'>" + q.nights + "</td>" +
                "<td class='num' data-label='Total'>" + money(q.total) + "</td></tr>";
      });

      rangeErr.classList.remove("show");
      results.innerHTML = "<h2 style='margin-top:32px'>" + longDate(ci) + " to " + longDate(co) + "</h2>" +
        "<p class='sub'>" + nightsBetween(ci, co) + " night" + (nightsBetween(ci, co) === 1 ? "" : "s") +
        ", " + guests + " guest" + (guests === 1 ? "" : "s") + ". " + free + " of " + ROOMS.length +
        " rooms free for those dates.</p>" +
        "<table class='price stack'><thead><tr><th>Room</th><th class='num'>Availability</th><th class='num'>Per night</th><th class='num'>Nights</th><th class='num'>Total</th></tr></thead><tbody>" +
        rows + "</tbody></table>";
      note.hidden = false;
    });
    checkForm.dispatchEvent(new Event("submit"));
  }

  /* ---------------------------------------------------------------- booking page */
  var bookForm = document.getElementById("book-form");
  if (bookForm) {
    var body = document.getElementById("summary-body");
    var empty = document.getElementById("summary-empty");
    var sent = document.getElementById("sent");

    function current() {
      var ci = parseDate(document.getElementById("ci").value);
      var co = parseDate(document.getElementById("co").value);
      var id = document.getElementById("room").value;
      var room = null;
      ROOMS.forEach(function (r) { if (r.id === id) room = r; });
      return { ci: ci, co: co, room: room };
    }

    function render() {
      var c = current();
      if (!c.ci || !c.co || !c.room || c.co <= c.ci) { body.hidden = true; empty.hidden = false; return; }
      var q = quote(c.room, c.ci, c.co);
      var guests = (+document.getElementById("adults").value || 1) + (+document.getElementById("children").value || 0);
      var seasonLine = q.highNights && q.lowNights
        ? q.highNights + " high-season night" + (q.highNights === 1 ? "" : "s") + ", " + q.lowNights + " low-season"
        : (q.highNights ? "High season" : "Low season");
      body.innerHTML =
        "<table>" +
        "<tr><td>Room</td><td>" + c.room.name + "</td></tr>" +
        "<tr><td>Arrive</td><td>" + longDate(c.ci) + "</td></tr>" +
        "<tr><td>Leave</td><td>" + longDate(c.co) + "</td></tr>" +
        "<tr><td>Nights</td><td>" + q.nights + "</td></tr>" +
        "<tr><td>Guests</td><td>" + guests + "</td></tr>" +
        "<tr><td>Season</td><td>" + seasonLine + "</td></tr>" +
        "<tr><td>Average a night</td><td>" + money(q.nightly) + "</td></tr>" +
        "<tr class='total'><td>Total</td><td>" + money(q.total) + "</td></tr>" +
        "<tr><td>Deposit, a quarter</td><td>" + money(q.deposit) + "</td></tr>" +
        "</table>" +
        "<p class='small'>Breakfast, VAT and parking are in that total. No booking fee.</p>";
      body.hidden = false;
      empty.hidden = true;
    }

    ["ci", "co", "room", "adults", "children"].forEach(function (id) {
      document.getElementById(id).addEventListener("change", render);
      document.getElementById(id).addEventListener("input", render);
    });

    var ci = document.getElementById("ci"), co = document.getElementById("co");
    ci.value = iso(addDays(TODAY, 7));
    co.value = iso(addDays(TODAY, 9));

    bookForm.addEventListener("submit", function (event) {
      event.preventDefault();
      ["ci", "co", "room", "name", "email", "phone", "adults"].forEach(function (id) { setError(id, ""); });
      var c = current();
      var problems = checkDates(c.ci, c.co);
      var ok = true;
      if (problems.ci) { setError("ci", problems.ci); ok = false; }
      if (problems.co) { setError("co", problems.co); ok = false; }
      if (c.ci && c.co && c.co > c.ci && !roomIsFree(c.room, c.ci, c.co)) {
        setError("room", "That room is already booked for part of those dates. Pick another room or shift the dates.");
        ok = false;
      }
      var guests = (+document.getElementById("adults").value || 0) + (+document.getElementById("children").value || 0);
      if (c.room && guests > c.room.sleeps) {
        setError("adults", c.room.name + " sleeps " + c.room.sleeps + ". For " + guests + " guests choose a bigger room.");
        ok = false;
      }
      var name = document.getElementById("name").value.trim();
      if (name.length < 2) { setError("name", "We need a name to put on the booking."); ok = false; }
      var email = document.getElementById("email").value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setError("email", "That email does not look complete. Check it, because the confirmation goes there."); ok = false; }
      var phone = document.getElementById("phone").value.trim();
      if (phone && !/^[0-9 +()-]{7,}$/.test(phone)) { setError("phone", "That phone number has characters a phone number does not have."); ok = false; }
      if (!ok) { sent.hidden = true; return; }

      render();
      var q = quote(c.room, c.ci, c.co);
      sent.hidden = false;
      sent.textContent = "Demo only: nothing was sent. A real site would email " + name +
        " a confirmation for the " + c.room.name + " from " + longDate(c.ci) + " to " + longDate(c.co) +
        ", " + q.nights + " nights, total " + money(q.total) + ", deposit " + money(q.deposit) +
        ". No card was taken and no room was held.";
      document.getElementById("summary").scrollIntoView({ block: "center" });
    });

    render();
  }
})();

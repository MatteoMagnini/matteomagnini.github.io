(() => {
  const panel = document.querySelector('.talk-controls');
  const controls = {
    year: document.getElementById('talk-year'),
    type: document.getElementById('talk-type'),
    country: document.getElementById('talk-country'),
  };
  const filterNames = Object.keys(controls);
  const items = [...document.querySelectorAll('[data-talk]')];
  const groups = [...document.querySelectorAll('[data-talk-year]')];
  const summary = document.getElementById('talk-results');
  const reset = document.getElementById('talk-reset');
  let updateMarkers = () => {};

  function applyFilters() {
    const visible = items.filter(item => {
      item.hidden = !filterNames.every(name => !controls[name].value || item.dataset[name] === controls[name].value);
      return !item.hidden;
    });

    groups.forEach(group => { group.hidden = !group.querySelector('[data-talk]:not([hidden])'); });
    const presented = visible.filter(item => item.dataset.format !== 'Materials only').length;
    const materials = visible.length - presented;
    const places = new Set(visible.map(item => item.dataset.location).filter(Boolean));
    const text = [presented === 1 ? '1 talk' : `${presented} talks`];
    if (places.size) text.push(places.size === 1 ? '1 mapped city' : `${places.size} mapped cities`);
    if (materials) text.push(materials === 1 ? '1 materials-only contribution' : `${materials} materials-only contributions`);
    summary.textContent = visible.length ? text.join(' · ') : 'No entries match the selected filters.';
    reset.disabled = filterNames.every(name => !controls[name].value);
    updateMarkers(visible);
  }

  panel.hidden = false;
  summary.hidden = false;
  Object.values(controls).forEach(control => control.addEventListener('change', applyFilters));
  reset.addEventListener('click', () => {
    Object.values(controls).forEach(control => { control.value = ''; });
    applyFilters();
    controls.year.focus();
  });
  applyFilters();

  const mapElement = document.getElementById('talk-map');
  if (!window.L) return;

  fetch(mapElement.dataset.land)
    .then(response => {
      if (!response.ok) throw new Error('Map data unavailable');
      return response.json();
    })
    .then(land => {
      mapElement.closest('.talk-map-panel').hidden = false;
      const world = L.latLngBounds([[-61, -179], [82, 179]]);
      const map = L.map(mapElement, {
        crs: L.CRS.EPSG4326,
        scrollWheelZoom: false,
        minZoom: 0,
        maxZoom: 9,
        zoomSnap: 0.25,
        maxBounds: [[-85, -225], [85, 225]],
        maxBoundsViscosity: 0.85,
      });
      map.attributionControl.setPrefix('<a href="https://leafletjs.com/">Leaflet</a>');
      const attribution = '<a href="https://www.naturalearthdata.com/">Natural Earth</a>';
      L.geoJSON(land, {
        interactive: false,
        style: { color: '#b2c8c0', weight: 0.55, fillColor: '#cdded3', fillOpacity: 1 },
        attribution,
      }).addTo(map);
      const markers = L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 35,
        iconCreateFunction(cluster) {
          const label = document.createElement('span');
          const cities = cluster.getChildCount();
          label.textContent = cities;
          label.setAttribute('aria-label', `${cities} cities. Zoom in to see talks.`);
          return L.divIcon({ className: 'talk-marker talk-cluster', html: label, iconSize: [34, 34] });
        },
      }).addTo(map);
      const fitButton = document.getElementById('fit-talks');
      let bounds = L.latLngBounds([]);

      function fitLocations() {
        map.fitBounds(bounds.isValid() ? bounds : world, { padding: [28, 26], maxZoom: 5, animate: false });
      }

      map.fitBounds(world, { animate: false });
      fitButton.addEventListener('click', fitLocations);
      updateMarkers = visible => {
        markers.clearLayers();
        bounds = L.latLngBounds([]);
        const locations = new Map();
        for (const item of visible) {
          const { location, coordinates } = item.dataset;
          if (!coordinates) continue;
          if (!locations.has(location)) locations.set(location, { coordinates: coordinates.split(',').map(Number), talks: [] });
          locations.get(location).talks.push(item);
        }

        for (const [location, { coordinates, talks }] of locations) {
          const count = document.createElement('span');
          count.textContent = talks.length;
          count.setAttribute('aria-hidden', 'true');
          const icon = L.divIcon({ className: 'talk-marker', html: count, iconSize: [27, 27] });
          const titleText = `${location}, ${talks.length} ${talks.length === 1 ? 'talk' : 'talks'}`;
          const marker = L.marker(coordinates, { icon, title: titleText });
          marker.on('add', () => marker.getElement()?.setAttribute('aria-label', titleText));
          const caption = document.createElement('div');
          const title = document.createElement('strong');
          title.textContent = location;
          caption.append(title);
          const list = document.createElement('ul');
          for (const talk of talks) {
            const row = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = talk.querySelector('h3').textContent.trim();
            button.addEventListener('click', () => {
              map.closePopup();
              const link = talk.querySelector('h3 a');
              link.focus({ preventScroll: true });
              talk.scrollIntoView({ block: 'center' });
            });
            row.append(button);
            list.append(row);
          }
          caption.append(list);
          marker.bindPopup(caption).addTo(markers);
          bounds.extend(coordinates);
        }
        fitButton.disabled = !bounds.isValid();
      };
      applyFilters();
      const resize = new ResizeObserver(() => map.invalidateSize());
      resize.observe(mapElement);
      if (window.location.hash === "#talk-map") mapElement.scrollIntoView();
    })
    .catch(error => {
      mapElement.closest('.talk-map-panel').hidden = true;
      console.warn('Talk map could not be loaded.', error);
    });
})();

/* Amigo secreto - script.js
   - añade participantes, genera asignaciones (derangement),
   - permite revelar individualmente y exportar a CSV.
*/
document.addEventListener('DOMContentLoaded', () => {
    const nameInput = document.getElementById('nameInput');
    const addBtn = document.getElementById('addBtn');
    const participantsList = document.getElementById('participantsList');
    const shuffleBtn = document.getElementById('shuffleBtn');
    const resultsList = document.getElementById('resultsList');
    const exportBtn = document.getElementById('exportBtn');
    const resetBtn = document.getElementById('resetBtn');
    const particlesContainer = document.getElementById('particles');

    // Estado
    let participants = [];
    let assignments = {}; // {giver: receiver}

    // ---- Partículas (creación optimizada) ----
    function createParticles(n = 28) {
        particlesContainer.innerHTML = '';
        for (let i = 0; i < n; i++) {
            const p = document.createElement('div');
            p.className = 'particle';
            // propiedades aleatorias
            const size = Math.random() * 6 + 3;
            p.style.width = `${size}px`;
            p.style.height = `${size}px`;
            p.style.left = `${Math.random() * 100}%`;
            p.style.top = `${Math.random() * 100}%`;
            p.style.opacity = 0.6 + Math.random() * 0.4;
            p.style.animationDuration = `${4 + Math.random() * 6}s`;
            p.style.animationDelay = `${Math.random() * 3}s`;
            // color random usando hsl para tonos neon
            const hue = Math.floor(Math.random() * 360);
            p.style.background = `hsl(${hue} 100% 60%)`;
            p.style.boxShadow = `0 0 ${6 + Math.random() * 12}px hsla(${hue} 100% 60% / 50%)`;
            particlesContainer.appendChild(p);
        }
    }
    createParticles();

    // ---- UI helpers ----
    function renderParticipants() {
        participantsList.innerHTML = '';
        participants.forEach((name, idx) => {
            const li = document.createElement('li');
            li.innerHTML = `
                <span>${escapeHtml(name)}</span>
                <div>
                    <button class="remove-btn" data-idx="${idx}" title="Eliminar">Eliminar</button>
                </div>
            `;
            participantsList.appendChild(li);
        });
    }

    function renderResults() {
        resultsList.innerHTML = '';
        if (Object.keys(assignments).length === 0) {
            resultsList.innerHTML = `<p style="color:var(--text-dim)">Aún no hay asignaciones. Genera una.</p>`;
            return;
        }

        participants.forEach(giver => {
            const card = document.createElement('div');
            card.className = 'result-card';
            const receiver = assignments[giver];
            const span = document.createElement('div');
            span.textContent = giver;
            const buttons = document.createElement('div');

            const revealBtn = document.createElement('button');
            revealBtn.className = 'reveal-btn';
            revealBtn.textContent = 'Revelar';
            revealBtn.addEventListener('click', () => {
                // mostrar receptáculo temporalmente
                showTemporaryReveal(revealBtn, receiver);
            });

            buttons.appendChild(revealBtn);
            card.appendChild(span);
            card.appendChild(buttons);
            resultsList.appendChild(card);
        });
    }

    function showTemporaryReveal(button, receiver) {
        const prev = button.textContent;
        button.textContent = receiver;
        button.disabled = true;
        // muestra 6 segundos
        setTimeout(() => {
            button.textContent = prev;
            button.disabled = false;
        }, 6000);
    }

    // escape simple para evitar inyección de HTML
    function escapeHtml(s){ return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

    // ---- Events ----
    addBtn.addEventListener('click', () => {
        const val = nameInput.value.trim();
        if (!val) return;
        if (participants.includes(val)) {
            alert('Ese nombre ya fue añadido.');
            nameInput.value = '';
            return;
        }
        participants.push(val);
        nameInput.value = '';
        renderParticipants();
    });

    nameInput.addEventListener('keydown', (e)=>{
        if (e.key === 'Enter') addBtn.click();
    });

    participantsList.addEventListener('click', e => {
        if (e.target.matches('.remove-btn')) {
            const idx = Number(e.target.dataset.idx);
            participants.splice(idx, 1);
            renderParticipants();
        }
    });

    // ---- DERANGEMENT: generar asignaciones sin auto-asignaciones ----
    function shuffleArray(arr) {
        // Fisher-Yates
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function generateAssignments(names) {
        if (names.length < 2) {
            return null;
        }
        // Intentar generar una derangement con reintentos limitados
        const maxAttempts = 2000;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            const receivers = shuffleArray(names);
            let valid = true;
            for (let i = 0; i < names.length; i++) {
                if (names[i] === receivers[i]) { valid = false; break; }
            }
            if (valid) {
                const map = {};
                for (let i = 0; i < names.length; i++) map[names[i]] = receivers[i];
                return map;
            }
        }
        // Si falló, usar algoritmo de derangement constructivo
        return derangementConstructive(names);
    }

    // Método constructivo: rotación simple y swap si hay empates
    function derangementConstructive(names) {
        const n = names.length;
        const receivers = names.slice();
        // rotamos 1 posición
        receivers.push(receivers.shift());
        // arreglar auto-asignaciones (si alguno coincide)
        for (let i = 0; i < n; i++) {
            if (names[i] === receivers[i]) {
                // swap con next (circular)
                const j = (i + 1) % n;
                [receivers[i], receivers[j]] = [receivers[j], receivers[i]];
            }
        }
        const map = {};
        for (let i = 0; i < n; i++) map[names[i]] = receivers[i];
        return map;
    }

    shuffleBtn.addEventListener('click', () => {
        if (participants.length < 2) {
            alert('Añade al menos 2 participantes.');
            return;
        }
        assignments = generateAssignments(participants);
        if (!assignments) {
            alert('No fue posible generar asignaciones. Intenta de nuevo.');
            return;
        }
        renderResults();
        alert('Asignaciones generadas. Usa "Revelar" para ver tu asignado (se mostrará temporalmente).');
    });

    exportBtn.addEventListener('click', () => {
        if (!assignments || Object.keys(assignments).length === 0) {
            alert('No hay asignaciones para exportar. Genera primero.');
            return;
        }
        const rows = [['Giver','Receiver']];
        for (const giver of Object.keys(assignments)) rows.push([giver, assignments[giver]]);
        const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');
        const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'amigo_secreto_assignments.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    });

    resetBtn.addEventListener('click', () => {
        if (!confirm('Borrar participantes y asignaciones?')) return;
        participants = [];
        assignments = {};
        renderParticipants();
        renderResults();
    });

    // Iniciar UI vacía
    renderParticipants();
    renderResults();

    // ---- generar partículas cada que se carga para el perfil lateral ----
    // ya se creó createParticles() arriba; si quieres refrescar:
    // createParticles(32);
});

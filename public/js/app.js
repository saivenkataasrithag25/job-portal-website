const API_URL='/api';
const token=localStorage.getItem('jobPortalToken');
let currentUser=null;

try {
    currentUser=JSON.parse(localStorage.getItem('jobPortalUser')||'null');
} catch {}

async function apiRequest(endpoint,options={}) {
    const headers={...(options.headers||{})};

    if(options.body && !(options.body instanceof FormData)) {
        headers['Content-Type']='application/json';
    }

    if(token) headers.Authorization=`Bearer ${token}`;

    const response=await fetch(`${API_URL}${endpoint}`,{
        ...options,
        headers
    });

    const data=await response.json().catch(()=>({}));

    if(!response.ok) throw new Error(data.message||'Something went wrong.');

    return data;
}

function saveSession(data) {
    localStorage.setItem('jobPortalToken',data.token);
    localStorage.setItem('jobPortalUser',JSON.stringify(data.user));
    window.location.href=getDashboardUrl(data.user.role);
}

function getDashboardUrl(role) {
    return ({
        seeker:'/seeker-dashboard.html',
        employer:'/employer-dashboard.html',
        admin:'/admin-dashboard.html'
    })[role]||'/';
}

function logout() {
    localStorage.removeItem('jobPortalToken');
    localStorage.removeItem('jobPortalUser');
    window.location.href='/';
}

function requireRole(role) {
    if(!token||!currentUser) {
        window.location.href='/login.html';
        return false;
    }

    if(currentUser.role!==role) {
        window.location.href=getDashboardUrl(currentUser.role);
        return false;
    }

    return true;
}

function showMessage(el,msg,type='success') {
    if(el) {
        el.textContent=msg;
        el.className=`message ${type}`;
    }
}

function setupNav() {
    const themeButton=document.createElement('button');

    themeButton.type='button';
    themeButton.className='theme-toggle';
    themeButton.textContent='◐ Theme';
    themeButton.setAttribute('aria-label','Toggle dark mode');

    const savedTheme=localStorage.getItem('careerConnectTheme');

    if(savedTheme==='dark') {
        document.body.classList.add('dark-theme');
    }

    const navHost=document.querySelector('.navbar nav');

    if(navHost&&!document.querySelector('.theme-toggle')) {
        navHost.appendChild(themeButton);
    }

    themeButton.addEventListener('click',()=>{
        document.body.classList.toggle('dark-theme');

        localStorage.setItem(
            'careerConnectTheme',
            document.body.classList.contains('dark-theme')?'dark':'light'
        );
    });

    const menu=document.getElementById('menuToggle');
    const nav=document.getElementById('navLinks');

    if(menu&&nav) {
        menu.addEventListener('click',()=>nav.classList.toggle('show'));
    }

    const login=document.getElementById('loginNav');
    const register=document.getElementById('registerNav');
    const logoutLink=document.getElementById('homeLogoutBtn');
    const apps=document.getElementById('myApplicationsNav');
    const saved=document.getElementById('savedJobsNav');
    const notifications=document.getElementById('notificationsNav');

    if(currentUser) {
        if(login) {
            login.textContent='Dashboard';
            login.href=getDashboardUrl(currentUser.role);
            login.style.display='';
        }

        if(register) register.style.display='none';

        if(logoutLink) {
            logoutLink.style.display='';
            logoutLink.addEventListener('click',e=>{
                e.preventDefault();
                logout();
            });
        }

        if(apps) apps.style.display=currentUser.role==='seeker'?'':'none';
        if(saved) saved.style.display=currentUser.role==='seeker'?'':'none';
        if(notifications) notifications.style.display='';

        const find=document.getElementById('navFindJobs');
        const explore=document.getElementById('exploreJobsBtn');

        if(['employer','admin'].includes(currentUser.role)) {
            if(find) find.style.display='none';
            if(explore) explore.style.display='none';
        }

        const create=document.getElementById('createAccountBtn');
        const join=document.getElementById('joinSection');

        if(create) create.style.display='none';
        if(join) join.style.display='none';

    } else {
        if(logoutLink) logoutLink.style.display='none';
        if(apps) apps.style.display='none';
        if(saved) saved.style.display='none';
        if(notifications) notifications.style.display='none';
    }

    document.querySelectorAll('#logoutBtn').forEach(el=>{
        el.addEventListener('click',e=>{
            e.preventDefault();
            logout();
        });
    });
}

document.addEventListener('DOMContentLoaded',setupNav);
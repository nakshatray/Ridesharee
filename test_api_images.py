import requests

# Test login - try to find a real account
login = requests.post('http://localhost:9000/api/auth/login', 
    json={'email': 'test@test.com', 'password': 'test123'}, timeout=5)
print('Login status:', login.status_code)

if login.status_code != 200:
    # Try another
    login = requests.post('http://localhost:9000/api/auth/login', 
        json={'email': 'admin@smartmove.ai', 'password': 'admin123'}, timeout=5)
    print('Login2 status:', login.status_code)

if login.status_code == 200:
    token = login.json().get('access_token', '')
    headers = {'Authorization': 'Bearer ' + token}
    res = requests.post('http://localhost:9000/api/traveltwin/search', 
        json={'sort_by': 'price_asc'}, headers=headers, timeout=20)
    print('Search status:', res.status_code)
    if res.status_code == 200:
        data = res.json()
        print('Total vehicles:', len(data))
        for v in data[:5]:
            img = v.get('image_url', 'MISSING')
            print(v['brand'], v['model'], '->', img[:60] if img else 'NULL')
    else:
        print('Error:', res.text[:300])
else:
    print('Could not login. Resp:', login.text[:200])

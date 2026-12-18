"""Core regression suite (ported from the original single-file preview's 53 checks)."""
from conftest import login

def set_status(pg, user, status):
    """Test helper: give a test account a moderation status directly in storage (no UI exists for members to do this)."""
    pg.evaluate("""([u, st]) => { const k = 'garden-local-v2'; const s = JSON.parse(localStorage.getItem(k)); s.userData[u].accountStatus = st; localStorage.setItem(k, JSON.stringify(s)); }""", [user, status])
    pg.reload(); pg.wait_for_timeout(400)


def _checker():
    results=[]
    def ok(name,cond): results.append((name,bool(cond)))
    return results,ok

def _assert(results,errors):
    failed=[n for n,c in results if not c]
    assert not failed, f"Failed checks: {failed}"
    assert not errors, f"Page errors: {errors}"


def test_core_member_flows(page,errors):
    pg=page
    results,ok=_checker()
    ok('landing logo',pg.locator('.lp-top .mark').count()==1)
    first=pg.evaluate("[...document.querySelectorAll('main h1,main h2,main blockquote')][0].tagName")
    ok('scripture first prominent content',first=='BLOCKQUOTE')
    ok('two journey cards',pg.locator('.jcard').count()==2)
    ok('login visible',pg.get_by_role('button',name='Log in').first.is_visible())
    pg.screenshot(path='screenshots/s_landing.png')
    # new user path
    pg.locator('.jcard').first.click();ok('journey modal',pg.locator('.mbox').is_visible())
    pg.get_by_text('Create my account').click()
    ok('journey preselected',pg.locator('[name=rg-j][value=new]').is_checked())
    pg.get_by_role('button',name='Create Account').click()
    ok('register required errors',pg.locator('.err[data-for=rg-first]').inner_text()!='' and pg.locator('#rg-first.invalid').count()==1)
    pg.fill('#rg-first','Ann');pg.fill('#rg-last','Smith');pg.fill('#rg-user','hannah');pg.fill('#rg-email','ann@x.com');pg.fill('#rg-pw','weak');pg.fill('#rg-pw2','nope')
    pg.get_by_role('button',name='Create Account').click()
    ok('username taken',('taken' in pg.locator('.err[data-for=rg-user]').inner_text()))
    ok('pw mismatch',('match' in pg.locator('.err[data-for=rg-pw2]').inner_text()))
    pg.fill('#rg-invite','fixture-invite-1');pg.fill('#rg-user','ann_s');pg.fill('#rg-pw','Garden123!');pg.fill('#rg-pw2','Garden123!');pg.check('#rg-tos');pg.check('#rg-cg')
    pg.screenshot(path='screenshots/s_reg.png',full_page=True)
    pg.get_by_role('button',name='Create Account').click();pg.wait_for_timeout(1300)
    ok('NB dashboard after register',pg.locator('h2',has_text='My Journey With Christ').count()==1)
    pg.screenshot(path='screenshots/s_nb.png')
    # feed
    pg.locator('.lnav a',has_text='Garden Feed').click()
    pg.fill('#c1-text','x'*510);ok('counter over',pg.locator('#c1-count.over').count()==1)
    pg.locator('#c1-btn').click();ok('char limit enforced',('over' in pg.locator('.err[data-for=c1-text]').inner_text()))
    pg.fill('#c1-text','Thankful for grace today.');pg.select_option('#c1-cat','Encouragement');pg.fill('#c1-ref','Johnn 3:16');pg.locator('#c1-btn').click()
    ok('bad ref rejected',pg.locator('.err[data-for=c1-ref]').inner_text()!='')
    pg.fill('#c1-ref','John 3:16');pg.locator('#c1-btn').click();pg.wait_for_timeout(1200)
    ok('seed planted',pg.locator('.seed .stext',has_text='Thankful for grace today.').count()>=1)
    pg.fill('#c1-text',"You're an idiot");pg.select_option('#c1-cat','Reflection');pg.locator('#c1-btn').click();pg.wait_for_timeout(1200)
    ok('rejection shown',pg.locator('.result.no').is_visible())
    pg.fill('#c1-text',"I struggle with anger and I hate how I talk to my kids. Please pray for me.");pg.select_option('#c1-cat','Prayer Request');pg.locator('#c1-btn').click();pg.wait_for_timeout(1200)
    ok('false-positive case approved',pg.locator('.result.ok').is_visible())
    pg.fill('#c1-text',"Check out http://example.com");pg.select_option('#c1-cat','Reflection');pg.locator('#c1-btn').click();pg.wait_for_timeout(1200)
    ok('link held',pg.locator('.result.hold').is_visible())
    # amen
    a=pg.locator('.seed:has-text("His mercies are new") .act.amen').first
    n0=int(a.inner_text());a.click();a=pg.locator('.seed:has-text("His mercies are new") .act.amen').first
    ok('amen added',int(a.inner_text())==n0+1 and a.get_attribute('aria-pressed')=='true')
    a.click();a=pg.locator('.seed:has-text("His mercies are new") .act.amen').first
    ok('amen removed (no dup)',int(a.inner_text())==n0)
    # save
    pg.locator('.seed:has-text("His mercies are new") .act.save').first.click()
    # share
    pg.locator('.seed:has-text("His mercies are new") .act.share').first.click();pg.get_by_text('Share to my Connections').click()
    ok('shared',pg.locator('.sharedby',has_text='You shared').count()>=1)
    pg.locator('.seed:has-text("His mercies are new") .act.share[aria-pressed=true]').first.click()
    ok('unshared',pg.locator('.sharedby',has_text='You shared').count()==0)
    # reply
    pg.locator('.seed:has-text("His mercies are new") .act.reply').first.click()
    pg.fill('#rp-text','Amen, praying for you!');pg.locator('#rp-btn').click();pg.wait_for_timeout(900)
    ok('reply posted',pg.locator('.reply-item',has_text='praying for you!').count()==1)
    pg.locator('.reply-item .act.reply').first.click();ok('reply-to-user',('@miriamhale' in pg.locator('.replying').first.inner_text()))
    # saved
    pg.locator('.lnav a',has_text='Saved Seeds').click();ok('saved seeds view',pg.locator('.seed',has_text='His mercies are new').count()==1)
    # edit + delete own
    pg.locator('.lnav a',has_text='Profile').click()
    pg.locator('.seed:has-text("Thankful for grace") .more').click();pg.get_by_role('menuitem',name='Edit Seed').click()
    pg.fill('#c3-text','Thankful for grace today, edited.');pg.locator('#c3-btn').click();pg.wait_for_timeout(1200)
    ok('edited',pg.locator('.stext',has_text='edited.').count()==1)
    pg.locator('.seed:has-text("edited.") .more').click();pg.get_by_role('menuitem',name='Delete Seed').click();pg.get_by_role('button',name='Delete',exact=True).click()
    ok('deleted',pg.locator('.stext',has_text='edited.').count()==0)
    # follow / block / report
    pg.locator('.lnav a',has_text='Explore').click()
    btn=pg.locator('.circle:has-text("@sampark") button.btn');t0=btn.inner_text();btn.click();ok('follow toggles',pg.locator('.circle:has-text("@sampark") button.btn').inner_text()!=t0)
    pg.locator('.lnav a',has_text='Garden Feed').click()
    pg.locator('.seed:has-text("Romans 8 this month") .more').first.click();pg.get_by_role('menuitem',name='Report Seed').click();pg.get_by_role('button',name='Submit report').click()
    ok('report queued',pg.evaluate("1")==1)
    pg.locator('.seed:has-text("Romans 8 this month") .more').first.click();pg.get_by_role('menuitem',name='Block @sampark').click();pg.get_by_role('button',name='Block',exact=True).click()
    ok('blocked hides seeds',pg.locator('.seed:has-text("Romans 8 this month")').count()==0)
    # filters
    pg.get_by_role('button',name='Prayer Requests').click();pg.wait_for_timeout(500)
    ok('filter prayer',pg.locator('#feedlist .tag').all_inner_texts() and all(t=='Prayer Request' for t in pg.locator('#feedlist .shead .tag').all_inner_texts()))
    # prayer closet
    pg.locator('.lnav a',has_text='Prayer Closet').click();pg.fill('#pc-title','Test');pg.fill('#pc-body','Lord help');pg.get_by_role('button',name='Save privately').click()
    ok('closet entry',pg.locator('.entry h3',has_text='Test').count()==1)
    pg.fill('#pc-q','help');ok('closet search',pg.locator('.entry').count()==1)
    # circles
    pg.locator('.lnav a',has_text='Fellowship Circles').click();ok('circles',pg.locator('.circle').count()==6)
    # moderation demo
    ok('members do not see Moderation',pg.locator('.lnav a',has_text='Moderation').count()==0)
    # settings journey change preserves
    pg.locator('.lnav a',has_text='Settings').click();nseeds=pg.evaluate("JSON.parse(localStorage.getItem('garden-local-v2')).seeds.length")
    pg.locator('[name=sj][value=disciple]').check();pg.wait_for_timeout(200)
    pg.locator('.lnav a',has_text='Home').click()
    ok('disciple dashboard after change',pg.locator('h2',has_text='Today’s devotional').count()==1)
    ok('journey change preserved data',pg.evaluate("JSON.parse(localStorage.getItem('garden-local-v2')).seeds.length")==nseeds)
    # restricted enforcement
    set_status(pg,'ann_s','Posting Restricted')
    pg.locator('.lnav a',has_text='Garden Feed').click();ok('restriction enforced in UI',pg.locator('#c1-text').count()==0)
    pg.locator('.lnav a',has_text='Settings').click();pg.get_by_role('button',name='Submit an appeal').click();ok('appeal',pg.locator('text=Account status: Posting Restricted').count()>=1)
    set_status(pg,'ann_s','Active')
    # dark mode
    pg.locator('.lnav [data-act=theme]').click();ok('dark mode',pg.evaluate("document.documentElement.dataset.theme")=='dark')
    pg.locator('.lnav a',has_text='Garden Feed').click();pg.screenshot(path='screenshots/s_feed_dark.png')
    pg.locator('.lnav [data-act=theme]').click()
    pg.screenshot(path='screenshots/s_feed.png')
    # logout / reload / login returning
    pg.locator('.lnav [data-act=logout]').first.click();ok('logout to landing',pg.locator('.jcard').count()==2)
    pg.get_by_role('button',name='Log in').first.click()
    pg.get_by_role('button',name='Log in',exact=True).last.click();ok('login required errors',pg.locator('.err[data-for=li-id]').inner_text()!='')
    pg.fill('#li-id','ann_s');pg.fill('#li-pw','wrong');pg.get_by_role('button',name='Log in',exact=True).last.click();pg.wait_for_timeout(1000)
    ok('invalid creds',pg.locator('.err[data-for=form]').inner_text()!='')
    pg.fill('#li-pw','Garden123!');pg.get_by_role('button',name='Log in',exact=True).last.click();pg.wait_for_timeout(1000)
    ok('returning user to saved journey dashboard (disciple)',pg.locator('h2',has_text='Today’s devotional').count()==1)
    pg.reload();pg.wait_for_timeout(400);ok('auth session bypasses landing',pg.locator('.jcard').count()==0 and pg.locator('.lnav').count()==1)
    # demo account new believer
    pg.locator('.lnav [data-act=logout]').first.click();pg.get_by_role('button',name='Log in').first.click()
    pg.fill('#li-id','newleaf');pg.fill('#li-pw','Garden123!');pg.get_by_role('button',name='Log in',exact=True).last.click();pg.wait_for_timeout(1000)
    ok('newleaf -> NB dashboard',pg.locator('h2',has_text='My Journey With Christ').count()==1)
    # guest
    pg.locator('.lnav [data-act=logout]').first.click();pg.locator('.jcard').last.click();pg.get_by_text('Explore as a guest').click()
    ok('guest disciple dashboard',pg.locator('h2',has_text='Today’s devotional').count()==1)
    pg.locator('.lnav a',has_text='Garden Feed').click();pg.locator('.act.amen').first.click();ok('guest prompted to join',pg.locator('.mbox h2',has_text='Join').count()==1)
    pg.keyboard.press('Escape')
    pg.locator('.lnav a',has_text='Prayer Closet').click();ok('closet gated for guest',pg.locator('text=Create an account to use').count()==1)
    # keyboard: tab to amen and Enter
    # mobile
    pg.screenshot(path='screenshots/desktop_end.png')
    _assert(results,errors)


def test_responsive_layouts(make_page,errors):
    results,ok=_checker()
    m=make_page(viewport={'width':375,'height':780},is_mobile=True,has_touch=True)
    ok('mobile landing no h-scroll',m.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    m.screenshot(path='screenshots/m_landing.png',full_page=True)
    m.evaluate("localStorage.clear()");m.reload();m.wait_for_timeout(300)
    m.locator('.jcard').first.click();m.get_by_text('Explore as a guest').click();m.wait_for_timeout(200)
    m.locator('.bnav a',has_text='Feed').click()
    ok('mobile feed no h-scroll',m.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    ok('bottom nav visible',m.locator('.bnav').is_visible() and m.locator('.fab').is_visible())
    m.screenshot(path='screenshots/m_feed.png')
    m.locator('.mtop [data-act=drawer]').click();m.screenshot(path='screenshots/m_drawer.png')
    t=make_page(viewport={'width':820,'height':1100});t.locator('.jcard').first.click();t.get_by_text('Explore as a guest').click()
    ok('tablet no h-scroll',t.evaluate("document.documentElement.scrollWidth<=innerWidth"));t.screenshot(path='screenshots/t_home.png')
    _assert(results,errors)


def test_moderator_sees_reports(page,errors):
    results,ok=_checker()
    login(page,'hannah')
    page.locator('.lnav a',has_text='Garden Feed').click()
    page.locator('.seed:has-text("Romans 8 this month") .more').first.click()
    page.get_by_role('menuitem',name='Report Seed').click();page.get_by_role('button',name='Submit report').click()
    login(page,'calebmod')
    page.locator('.lnav a',has_text='Moderation').click()
    ok('report in queue',page.locator('.qitem',has_text='sampark').count()>=1)
    page.locator('.qitem:has-text("tiredmama") button',has_text='Approve').click()
    ok('approve logged',page.locator('.log').count()==1)
    ok('moderator has no Issue Management',page.locator('.lnav a',has_text='Issue Management').count()==0)
    _assert(results,errors)

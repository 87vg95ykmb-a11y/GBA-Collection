import importlib.util, tempfile, pathlib, json, unittest
P=pathlib.Path(__file__).with_name('update_catalogue.py')
spec=importlib.util.spec_from_file_location('up',P); m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class Fake:
    def get(self,host,**p):
        if p['action']=='query':
            return {'query':{'pages':[{'pageid':7,'title':'Example','extract':'Example is a Game Boy Advance game.','lastrevid':123,'langlinks':[]}]}}
        if p['prop']=='sections':return {'parse':{'sections':[{'line':'Plot','index':'1'},{'line':'Gameplay','index':'2'},{'line':'Reception','index':'3'}]}}
        return {'parse':{'text':'<p>A real sample paragraph.<sup>[1]</sup></p><table><tr><td><p>Ignore table.</p></td></tr></table><p>Second paragraph.</p>'}}
class TestUpdate(unittest.TestCase):
    def setUp(self):
        self.game=['eu-001','Example','',[],2003,2003,'dev','pub',['EU'],{'EU':2003},{'EU':'Example'}]
    def test_extract(self):
        self.assertEqual(m.excerpt('<p>A<sup>1</sup> B.</p><table><p>skip</p></table><p>C.</p>'),'A B.\n\nC.')
    def test_enrich(self):
        d=m.enrich(Fake(),self.game,{},12345)
        self.assertEqual(d['article']['rev'],123)
        self.assertIn('A real sample',d['reception']['en']['text'])
        self.assertNotIn('Ignore',d['gameplay'])
        self.assertEqual(d['checkedAt'],12345)
        self.assertEqual(d['sourceRevisions']['en'],123)
    def test_not_found_preserves(self):
        class Empty:
            def get(self,*a,**kw):return {'query':{'pages':[]}}
        old={'article':{'title':'Example'},'synopsis':'keep me'}
        self.assertEqual(m.enrich(Empty(),self.game,old,77)['synopsis'],'keep me')
    def test_run(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp)
            (root/'app.js').write_text('const GBA_CATALOGUE = '+json.dumps([self.game])+'.map(x=>x);')
            self.assertEqual(m.run(root,Fake(),75),0)
            state=m.load_state(root/'catalogue-updates.js')
            self.assertEqual(state['stats']['reception'],1)
            before=(root/'catalogue-updates.js').read_bytes()
            class Fail:
                def get(self,*a,**kw):raise m.Stop('test failure')
            self.assertEqual(m.run(root,Fail(),75),1)
            self.assertEqual(before,(root/'catalogue-updates.js').read_bytes())
if __name__=='__main__':unittest.main()

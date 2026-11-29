import unittest,math
from analyze import quantile,stats,signflip
class Methods(unittest.TestCase):
    def test_linear_quantiles(self):
        self.assertAlmostEqual(quantile([4,1,3,2],.95),3.85)
        self.assertEqual(quantile([1],.5),1)
    def test_sample_sd_and_missing(self):
        self.assertEqual(stats([1,2,3])['sample_sd'],1)
        self.assertEqual(stats([None,''])['n'],0)
        self.assertIsNone(stats([1])['sample_sd'])
    def test_exact_signflip_extremes(self):
        self.assertEqual(signflip([1,1,1,1,1]),.0625)
        self.assertEqual(signflip([-1,-1,-1,-1,-1]),.0625)
        self.assertEqual(signflip([0,0,0,0,0]),1)
    def test_signflip_sign_invariance(self):
        ds=[1,2,-3,4,-5]
        self.assertEqual(signflip(ds),signflip([-x for x in ds]))
if __name__=='__main__':unittest.main()

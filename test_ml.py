"""
Test ML Prediction Module
"""
import sys
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ROOT)

print("=" * 70)
print("ML PREDICTION TEST")
print("=" * 70)

try:
    from ml.src.predict import predict
    
    test_text = "I hate you so much, you are disgusting"
    print(f"\nTest text: {test_text}")
    print("\nRunning prediction...")
    
    result = predict(test_text, use_distilbert=True)
    
    print("\n[RESULT]")
    print(f"  Final Label: {result['final_label_name']}")
    print(f"  Confidence: {result['final_confidence']:.2%}")
    print(f"  Severity: {result['severity']:.2f}")
    print(f"  Is Toxic: {result['is_toxic']}")
    print(f"  Inference Time: {result['inference_ms']}ms")
    
    print("\n[PRIMARY MODEL]")
    print(f"  Model: {result['primary']['model']}")
    print(f"  Label: {result['primary']['label_name']}")
    print(f"  Confidence: {result['primary']['confidence']:.2%}")
    
    print("\n[ENSEMBLE MODEL]")
    print(f"  Model: {result['ensemble']['model']}")
    print(f"  Label: {result['ensemble']['label_name']}")
    print(f"  Confidence: {result['ensemble']['confidence']:.2%}")
    
    if result.get('token_weights'):
        print("\n[TOKEN WEIGHTS] (top 10)")
        for tw in result['token_weights'][:10]:
            print(f"  {tw['token']:15s} {tw['weight']:.4f}")
    
    print("\n" + "=" * 70)
    print("ML PREDICTION TEST PASSED")
    print("=" * 70)
    
except Exception as e:
    print(f"\n✗ Error: {e}")
    import traceback
    traceback.print_exc()

from flask import Blueprint, request, jsonify
from mpesa_client import MpesaClient
from supabase_client import get_client

payment_bp = Blueprint('payment', __name__)
mpesa = MpesaClient()

@payment_bp.route('/api/payment/initiate', methods=['POST'])
def initiate_payment():
    """Initiate M-Pesa STK push payment"""
    try:
        data = request.get_json()
        
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Missing or invalid authorization"}), 401
        
        token = auth_header.replace('Bearer ', '')
        supabase = get_client()
        
        user_response = supabase.auth.get_user(token)
        if not user_response or not user_response.user:
            return jsonify({"error": "Invalid token"}), 401
        
        user_id = user_response.user.id
        
        # Extract payment data
        phone_number = data.get('phone_number')
        amount = data.get('amount', 100)  # Default premium price
        plan_type = data.get('plan_type', 'monthly')
        
        if not phone_number:
            return jsonify({"error": "Phone number is required"}), 400
        
        # Format phone number (ensure it's in 254XXXXXXXXX format)
        if phone_number.startswith('0'):
            phone_number = '254' + phone_number[1:]
        elif phone_number.startswith('+'):
            phone_number = phone_number[1:]
        
        # Initiate STK push
        response = mpesa.initiate_stk_push(
            phone_number=phone_number,
            amount=amount,
            account_reference=f"Askisi-{user_id[:8]}"
        )
        
        # Log payment to database
        payment_record = supabase.table('payments').insert({
            'user_id': user_id,
            'merchant_request_id': response.get('MerchantRequestID'),
            'checkout_request_id': response.get('CheckoutRequestID'),
            'phone_number': phone_number,
            'amount': amount,
            'plan_type': plan_type,
            'status': 'pending'
        }).execute()
        
        print(f"✅ Payment logged: {payment_record.data}")
        
        return jsonify({
            "success": True,
            "data": response,
            "payment_id": payment_record.data[0]['id'] if payment_record.data else None
        }), 200
        
    except Exception as e:
        print(f"Error initiating payment: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": "Failed to initiate payment", "details": str(e)}), 500

@payment_bp.route('/api/payment/test-activate-premium', methods=['POST'])
def test_activate_premium():
    """TEST ENDPOINT: Manually activate premium (for testing without actual payment)"""
    try:
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Missing or invalid authorization"}), 401
        
        token = auth_header.replace('Bearer ', '')
        supabase = get_client()
        
        user_response = supabase.auth.get_user(token)
        if not user_response or not user_response.user:
            return jsonify({"error": "Invalid token"}), 401
        
        user_id = user_response.user.id
        
        # Update user to premium
        result = supabase.table('profiles').update({
            'is_premium': True
        }).eq('id', user_id).execute()
        
        print(f"✅ TEST: Premium activated for user: {user_id}")
        
        return jsonify({
            "success": True,
            "message": "Premium activated successfully!",
            "data": result.data
        }), 200
        
    except Exception as e:
        print(f"Error activating premium: {e}")
        return jsonify({"error": "Failed to activate premium", "details": str(e)}), 500

@payment_bp.route('/api/payment/callback', methods=['POST'])
def payment_callback():
    """Handle M-Pesa payment callback"""
    try:
        data = request.get_json()
        
        # Log the callback for debugging
        print(f"M-Pesa Callback received: {data}")
        
        # Extract callback data
        stk_callback = data.get('Body', {}).get('stkCallback', {})
        result_code = stk_callback.get('ResultCode')
        result_desc = stk_callback.get('ResultDesc')
        merchant_request_id = stk_callback.get('MerchantRequestID')
        checkout_request_id = stk_callback.get('CheckoutRequestID')
        
        supabase = get_client()
        
        if result_code == 0:
            # Payment successful - Activate premium!
            print(f"Payment successful: {result_desc}")
            
            # Extract metadata to get transaction details
            callback_metadata = stk_callback.get('CallbackMetadata', {}).get('Item', [])
            
            # Parse metadata
            mpesa_receipt = None
            transaction_date = None
            account_ref = None
            
            for item in callback_metadata:
                name = item.get('Name')
                if name == 'MpesaReceiptNumber':
                    mpesa_receipt = item.get('Value')
                elif name == 'TransactionDate':
                    transaction_date = item.get('Value')
                elif name == 'AccountReference':
                    account_ref = item.get('Value')
            
            # Update payment record
            payment_update = supabase.table('payments').update({
                'status': 'completed',
                'result_code': result_code,
                'result_desc': result_desc,
                'mpesa_receipt_number': mpesa_receipt,
                'transaction_date': transaction_date
            }).eq('checkout_request_id', checkout_request_id).execute()
            
            print(f"✅ Payment record updated: {mpesa_receipt}")
            
            if account_ref and account_ref.startswith('Askisi-'):
                # Extract user_id from account reference
                user_id_partial = account_ref.replace('Askisi-', '')
                
                # Find user by partial ID match
                profiles_result = supabase.table('profiles').select('id').execute()
                
                matching_user_id = None
                for profile in profiles_result.data:
                    if profile['id'].startswith(user_id_partial):
                        matching_user_id = profile['id']
                        break
                
                if matching_user_id:
                    # Update user to premium
                    supabase.table('profiles').update({
                        'is_premium': True
                    }).eq('id', matching_user_id).execute()
                    
                    print(f"✅ Premium activated for user: {matching_user_id}")
                else:
                    print(f"⚠️ Could not find user with partial ID: {user_id_partial}")
            
            return jsonify({
                "ResultCode": 0,
                "ResultDesc": "Accepted"
            }), 200
        else:
            # Payment failed - update status
            print(f"Payment failed: {result_desc}")
            
            supabase.table('payments').update({
                'status': 'failed',
                'result_code': result_code,
                'result_desc': result_desc
            }).eq('checkout_request_id', checkout_request_id).execute()
            
            return jsonify({
                "ResultCode": 1,
                "ResultDesc": "Failed"
            }), 200
        
    except Exception as e:
        print(f"Error processing callback: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            "ResultCode": 1,
            "ResultDesc": "Error processing callback"
        }), 500

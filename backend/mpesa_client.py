import requests
import os
import base64
from datetime import datetime

class MpesaClient:
    def __init__(self):
        self.consumer_key = os.environ.get("DARAJA_CONSUMER_KEY")
        self.consumer_secret = os.environ.get("DARAJA_CONSUMER_SECRET")
        self.shortcode = os.environ.get("MPESA_SHORTCODE")
        self.passkey = os.environ.get("MPESA_PASSKEY")
        self.callback_url = os.environ.get("MPESA_CALLBACK_URL")
        self.env = os.environ.get("MPESA_ENVIRONMENT", "sandbox")
        
        if self.env == "sandbox":
            self.base_url = "https://sandbox.safaricom.co.ke"
        else:
            self.base_url = "https://api.safaricom.co.ke"

    def get_access_token(self):
        url = f"{self.base_url}/oauth/v1/generate?grant_type=client_credentials"
        auth_str = f"{self.consumer_key}:{self.consumer_secret}"
        encoded_auth = base64.b64encode(auth_str.encode()).decode()
        
        headers = {
            "Authorization": f"Basic {encoded_auth}"
        }
        
        response = requests.get(url, headers=headers)
        return response.json().get("access_token")

    def initiate_stk_push(self, phone_number, amount, account_reference="Askisi Premium"):
        access_token = self.get_access_token()
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }
        
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        password_str = f"{self.shortcode}{self.passkey}{timestamp}"
        password = base64.b64encode(password_str.encode()).decode()
        
        payload = {
            "BusinessShortCode": self.shortcode,
            "Password": password,
            "Timestamp": timestamp,
            "TransactionType": "CustomerPayBillOnline",
            "Amount": amount,
            "PartyA": phone_number,
            "PartyB": self.shortcode,
            "PhoneNumber": phone_number,
            "CallBackURL": self.callback_url,
            "AccountReference": account_reference,
            "TransactionDesc": "Payment for Askisi Premium"
        }
        
        url = f"{self.base_url}/mpesa/stkpush/v1/processrequest"
        response = requests.post(url, json=payload, headers=headers)
        return response.json()

package ch.azmo.pravalegko

import android.app.Activity
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import org.json.JSONObject

/**
 * Achats Google Play pour Права Легко.
 * Produits à créer dans la Google Play Console avec exactement ces identifiants :
 *  - abonnements : pravalegko_week, pravalegko_month, pravalegko_3months (une offre de base chacun)
 *  - produit unique : pravalegko_lifetime
 */
class Billing(private val activity: Activity, private val send: (String) -> Unit) : PurchasesUpdatedListener {
    companion object {
        val SUBS = listOf("pravalegko_week", "pravalegko_month", "pravalegko_3months")
        val INAPP = listOf("pravalegko_lifetime")
    }

    private val client = BillingClient.newBuilder(activity)
        .setListener(this)
        .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
        .build()
    private val details = mutableMapOf<String, ProductDetails>()
    private var premium = false
    private var ready = false

    fun start() {
        client.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(result: BillingResult) {
                if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                    ready = true
                    loadProducts()
                    refresh()
                }
            }

            override fun onBillingServiceDisconnected() {
                ready = false
            }
        })
    }

    fun end() {
        client.endConnection()
    }

    private fun loadProducts() {
        query(SUBS, BillingClient.ProductType.SUBS)
        query(INAPP, BillingClient.ProductType.INAPP)
    }

    private fun query(ids: List<String>, type: String) {
        val params = QueryProductDetailsParams.newBuilder()
            .setProductList(ids.map {
                QueryProductDetailsParams.Product.newBuilder().setProductId(it).setProductType(type).build()
            })
            .build()
        client.queryProductDetailsAsync(params) { result, list ->
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                list.productDetailsList.forEach { details[it.productId] = it }
                push()
            }
        }
    }

    fun refresh() {
        if (!ready) { if (client.connectionState == BillingClient.ConnectionState.DISCONNECTED) start(); return }
        var subsDone = false
        var inappDone = false
        var active = false
        fun check(list: List<Purchase>) {
            list.forEach { p ->
                if (p.purchaseState == Purchase.PurchaseState.PURCHASED) {
                    active = true
                    acknowledge(p)
                }
            }
        }
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build()) { r, list ->
            if (r.responseCode == BillingClient.BillingResponseCode.OK) check(list)
            subsDone = true
            if (inappDone) { premium = active; push() }
        }
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build()) { r, list ->
            if (r.responseCode == BillingClient.BillingResponseCode.OK) check(list)
            inappDone = true
            if (subsDone) { premium = active; push() }
        }
    }

    private fun acknowledge(p: Purchase) {
        if (p.isAcknowledged) return
        client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.purchaseToken).build()) {}
    }

    fun handle(json: String) {
        val msg = try { JSONObject(json) } catch (e: Exception) { return }
        when {
            msg.has("ready") -> { push(); if (ready) { loadProducts(); refresh() } }
            msg.has("buy") -> buy(msg.getString("buy"))
            msg.has("restore") -> { refresh(); push("ok") }
        }
    }

    private fun buy(id: String) {
        val pd = details[id] ?: run { push("error"); return }
        val product = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(pd)
        if (pd.productType == BillingClient.ProductType.SUBS) {
            val offer = pd.subscriptionOfferDetails?.firstOrNull() ?: run { push("error"); return }
            product.setOfferToken(offer.offerToken)
        }
        val flow = BillingFlowParams.newBuilder().setProductDetailsParamsList(listOf(product.build())).build()
        val r = client.launchBillingFlow(activity, flow)
        if (r.responseCode != BillingClient.BillingResponseCode.OK) push("error")
    }

    override fun onPurchasesUpdated(result: BillingResult, purchases: MutableList<Purchase>?) {
        when (result.responseCode) {
            BillingClient.BillingResponseCode.OK -> {
                purchases?.forEach { if (it.purchaseState == Purchase.PurchaseState.PURCHASED) acknowledge(it) }
                if (purchases?.any { it.purchaseState == Purchase.PurchaseState.PURCHASED } == true) premium = true
                push("ok")
                refresh()
            }
            BillingClient.BillingResponseCode.USER_CANCELED -> push("cancel")
            BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED -> { refresh(); push("ok") }
            else -> push("error")
        }
    }

    private fun price(pd: ProductDetails): String? =
        if (pd.productType == BillingClient.ProductType.SUBS)
            pd.subscriptionOfferDetails?.firstOrNull()?.pricingPhases?.pricingPhaseList?.lastOrNull()?.formattedPrice
        else pd.oneTimePurchaseOfferDetails?.formattedPrice

    private fun push(done: String? = null) {
        val products = JSONObject()
        details.values.forEach { pd ->
            price(pd)?.let { products.put(pd.productId, JSONObject().put("price", it).put("title", pd.name)) }
        }
        val o = JSONObject().put("premium", premium).put("products", products)
        if (done != null) o.put("done", done)
        send(o.toString())
    }
}
